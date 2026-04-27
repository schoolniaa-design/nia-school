import express from "express"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { supabase } from "../config/supabase.js"
import { requireAdmin, requireSuperAdmin } from "../middleware/authMiddleware.js"
import { createActivityLog } from "../services/activityLogService.js"

const router = express.Router()

function normalizeTranslations(translations = {}) {
  return {
    ar: {
      name: translations.ar?.name || "",
      description: translations.ar?.description || "",
      age_range: translations.ar?.age_range || "",
    },
    en: {
      name: translations.en?.name || "",
      description: translations.en?.description || "",
      age_range: translations.en?.age_range || "",
    },
  }
}

const optionalCategoryWriteColumns = new Set([
  "name",
  "description",
  "description_ar",
  "description_en",
])

function getMissingColumn(error) {
  const message = error?.message || ""
  const quotedColumn = message.match(/'([a-zA-Z0-9_]+)' column/i)
  const doubleQuotedColumn = message.match(/column "([a-zA-Z0-9_]+)"/i)

  return quotedColumn?.[1] || doubleQuotedColumn?.[1] || null
}

async function runCategoryWrite(writeCategory, payload) {
  const nextPayload = { ...payload }
  let lastError = null

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const result = await writeCategory(nextPayload)

    if (!result.error) return result

    lastError = result.error

    const missingColumn = getMissingColumn(result.error)

    if (
      !missingColumn ||
      !optionalCategoryWriteColumns.has(missingColumn) ||
      !(missingColumn in nextPayload)
    ) {
      return result
    }

    delete nextPayload[missingColumn]
  }

  return {
    data: null,
    error: lastError,
  }
}

function formatCategory(category) {
  if (!category) return null

  return {
    ...category,
    name_ar: category.name_ar || category.name || "",
    name_en: category.name_en || category.name || "",
    description_ar: category.description_ar || category.description || "",
    description_en: category.description_en || category.description || "",
  }
}

function formatCourse(course) {
  const translations = {
    ar: { name: "", description: "", age_range: "" },
    en: { name: "", description: "", age_range: "" },
  }

  for (const translation of course.course_translations || []) {
    translations[translation.language] = {
      name: translation.name || "",
      description: translation.description || "",
      age_range: translation.age_range || "",
    }
  }

  return {
    ...course,
    categories: formatCategory(course.categories),
    translations,
    course_translations: undefined,
  }
}

async function upsertCourseTranslations(courseId, translations) {
  const normalized = normalizeTranslations(translations)

  const rows = ["ar", "en"].map((language) => ({
    course_id: courseId,
    language,
    name: normalized[language].name,
    description: normalized[language].description || null,
    age_range: normalized[language].age_range || null,
  }))

  const { error } = await supabase
    .from("course_translations")
    .upsert(rows, {
      onConflict: "course_id,language",
    })

  if (error) throw error
}

// =========================
// ADMIN LOGIN
// =========================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required.",
      })
    }

    const { data: admin, error } = await supabase
      .from("admins")
      .select("*")
      .eq("email", email)
      .eq("enabled", true)
      .single()

    if (error || !admin) {
      return res.status(401).json({
        message: "Invalid login credentials.",
      })
    }

    const passwordIsValid = await bcrypt.compare(password, admin.password_hash)

    if (!passwordIsValid) {
      return res.status(401).json({
        message: "Invalid login credentials.",
      })
    }

    const token = jwt.sign(
      {
        id: admin.id,
        full_name: admin.full_name,
        email: admin.email,
        role: admin.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    )

    res.json({
      token,
      admin: {
        id: admin.id,
        full_name: admin.full_name,
        email: admin.email,
        role: admin.role,
      },
    })
  } catch (error) {
    res.status(500).json({
      message: "Login failed.",
      error: error.message,
    })
  }
})

router.use(requireAdmin)

// =========================
// REGISTRATIONS
// =========================
router.get("/registrations", async (req, res) => {
  const { data, error } = await supabase
    .from("registrations")
    .select(`
      *,
      courses (
        id,
        name,
        price,
        currency,
        categories (
          id,
          name_ar,
          name_en,
          slug
        ),
        course_translations (
          language,
          name,
          description,
          age_range
        )
      )
    `)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })

  if (error) {
    return res.status(500).json({
      message: "Failed to fetch registrations.",
      error: error.message,
    })
  }

  res.json(
    data.map((registration) => ({
      ...registration,
      courses: registration.courses ? formatCourse(registration.courses) : null,
    }))
  )
})

router.patch("/registrations/:id", async (req, res) => {
  try {
    const { id } = req.params

    const allowedFields = [
      "course_id",
      "group_id",
      "student_full_name",
      "student_birth_date",
      "student_gender",
      "student_school_level",
      "student_address",
      "guardian_name",
      "guardian_phone",
      "emergency_phone",
      "medical_notes",
      "special_needs",
      "status",
      "payment_status",
      "notes",
    ]

    const updates = {}

    for (const field of allowedFields) {
      if (field in req.body) updates[field] = req.body[field]
    }

    updates.edited_by = req.admin.id
    updates.edited_at = new Date().toISOString()

    const { data: oldRegistration, error: oldError } = await supabase
      .from("registrations")
      .select("*")
      .eq("id", id)
      .single()

    if (oldError || !oldRegistration) {
      return res.status(404).json({ message: "Registration not found." })
    }

    const { data: updatedRegistration, error } = await supabase
      .from("registrations")
      .update(updates)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      return res.status(500).json({
        message: "Failed to update registration.",
        error: error.message,
      })
    }

    await createActivityLog({
      adminId: req.admin.id,
      adminName: req.admin.full_name,
      action: "updated_registration",
      entityType: "registration",
      entityId: id,
      entityLabel:
        updatedRegistration.student_full_name ||
        oldRegistration.student_full_name ||
        "Unknown student",
      oldData: oldRegistration,
      newData: updatedRegistration,
    })

    res.json(updatedRegistration)
  } catch (error) {
    res.status(500).json({
      message: "Server error.",
      error: error.message,
    })
  }
})

// =========================
// CATEGORIES
// =========================
router.get("/categories", async (req, res) => {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .is("deleted_at", null)
    .order("sort_order", { ascending: true })

  if (error) {
    return res.status(500).json({
      message: "Failed to fetch categories.",
      error: error.message,
    })
  }

  res.json(data.map(formatCategory))
})

router.post("/categories", async (req, res) => {
  try {
    const {
      slug,
      name_ar,
      name_en,
      description_ar,
      description_en,
      enabled = true,
      sort_order = 0,
    } = req.body

    if (!slug || !name_ar || !name_en) {
      return res.status(400).json({
        message: "Slug, Arabic name, and English name are required.",
      })
    }

    const insertPayload = {
      slug,
      name: name_en,
      name_ar,
      name_en,
      enabled,
      sort_order,
    }

    if (description_ar !== undefined) {
      insertPayload.description_ar = description_ar
    }

    if (description_en !== undefined) {
      insertPayload.description_en = description_en
    }

    if (description_ar !== undefined || description_en !== undefined) {
      insertPayload.description = description_ar || description_en || null
    }

    const { data: category, error } = await runCategoryWrite(
      (payload) =>
        supabase
          .from("categories")
          .insert(payload)
          .select()
          .single(),
      insertPayload
    )

    if (error) {
      return res.status(500).json({
        message: "Failed to create category.",
        error: error.message,
      })
    }

    await createActivityLog({
      adminId: req.admin.id,
      adminName: req.admin.full_name,
      action: "created_category",
      entityType: "category",
      entityId: category.id,
      entityLabel: category.name_en || category.name,
      oldData: null,
      newData: category,
    })

    res.status(201).json(formatCategory(category))
  } catch (error) {
    res.status(500).json({
      message: "Server error.",
      error: error.message,
    })
  }
})

router.patch("/categories/:id", async (req, res) => {
  try {
    const { id } = req.params

    const allowedFields = [
      "slug",
      "name_ar",
      "name_en",
      "description_ar",
      "description_en",
      "enabled",
      "sort_order",
    ]

    const updates = {}

    for (const field of allowedFields) {
      if (field in req.body) updates[field] = req.body[field]
    }

    if ("name_en" in req.body) {
      updates.name = req.body.name_en
    }

    if ("description_ar" in req.body || "description_en" in req.body) {
      updates.description =
        req.body.description_ar || req.body.description_en || null
    }

    const { data: oldCategory, error: oldError } = await supabase
      .from("categories")
      .select("*")
      .eq("id", id)
      .single()

    if (oldError || !oldCategory) {
      return res.status(404).json({ message: "Category not found." })
    }

    const { data: updatedCategory, error } = await runCategoryWrite(
      (payload) =>
        supabase
          .from("categories")
          .update(payload)
          .eq("id", id)
          .select()
          .single(),
      updates
    )

    if (error) {
      return res.status(500).json({
        message: "Failed to update category.",
        error: error.message,
      })
    }

    await createActivityLog({
      adminId: req.admin.id,
      adminName: req.admin.full_name,
      action: "updated_category",
      entityType: "category",
      entityId: id,
      entityLabel: updatedCategory.name_en || updatedCategory.name,
      oldData: oldCategory,
      newData: updatedCategory,
    })

    res.json(formatCategory(updatedCategory))
  } catch (error) {
    res.status(500).json({
      message: "Server error.",
      error: error.message,
    })
  }
})

router.delete("/categories/:id", async (req, res) => {
  try {
    const { id } = req.params

    const { data: oldCategory, error: oldError } = await supabase
      .from("categories")
      .select("*")
      .eq("id", id)
      .single()

    if (oldError || !oldCategory) {
      return res.status(404).json({ message: "Category not found." })
    }

    const { data: deletedCategory, error } = await supabase
      .from("categories")
      .update({
        enabled: false,
        deleted_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      return res.status(500).json({
        message: "Failed to delete category.",
        error: error.message,
      })
    }

    await createActivityLog({
      adminId: req.admin.id,
      adminName: req.admin.full_name,
      action: "deleted_category",
      entityType: "category",
      entityId: id,
      entityLabel: oldCategory.name_en || oldCategory.name,
      oldData: oldCategory,
      newData: deletedCategory,
    })

    res.json({
      message: "Category deleted successfully.",
      category: formatCategory(deletedCategory),
    })
  } catch (error) {
    res.status(500).json({
      message: "Server error.",
      error: error.message,
    })
  }
})

// =========================
// COURSES
// =========================
router.get("/courses", async (req, res) => {
  const { data, error } = await supabase
    .from("courses")
    .select(`
      *,
      categories (
        id,
        name_ar,
        name_en,
        slug
      ),
      course_translations (
        language,
        name,
        description,
        age_range
      )
    `)
    .is("deleted_at", null)
    .order("sort_order", { ascending: true })

  if (error) {
    return res.status(500).json({
      message: "Failed to fetch courses.",
      error: error.message,
    })
  }

  res.json(data.map(formatCourse))
})

router.post("/courses", async (req, res) => {
  try {
    const {
      category_id,
      slug,
      price,
      currency,
      seats_total,
      registration_open,
      enabled,
      sort_order,
      translations,
    } = req.body

    const normalizedTranslations = normalizeTranslations(translations)

    const fallbackName =
      normalizedTranslations.ar.name || normalizedTranslations.en.name

    const fallbackDescription =
      normalizedTranslations.ar.description ||
      normalizedTranslations.en.description ||
      null

    const fallbackAgeRange =
      normalizedTranslations.ar.age_range ||
      normalizedTranslations.en.age_range ||
      null

    if (!fallbackName || !slug) {
      return res.status(400).json({
        message: "Course Arabic or English name and slug are required.",
      })
    }

    const { data: course, error } = await supabase
      .from("courses")
      .insert({
        category_id: category_id || null,
        name: fallbackName,
        description: fallbackDescription,
        age_range: fallbackAgeRange,
        slug,
        price: price || 0,
        currency: currency || "DZD",
        seats_total: seats_total || 0,
        seats_taken: 0,
        registration_open: registration_open ?? true,
        enabled: enabled ?? true,
        sort_order: sort_order || 0,
        created_by: req.admin.id,
        updated_by: req.admin.id,
      })
      .select()
      .single()

    if (error) {
      return res.status(500).json({
        message: "Failed to create course.",
        error: error.message,
      })
    }

    await upsertCourseTranslations(course.id, normalizedTranslations)

    const { data: fullCourse, error: fullCourseError } = await supabase
      .from("courses")
      .select(`
        *,
        categories (
          id,
          name_ar,
          name_en,
          slug
        ),
        course_translations (
          language,
          name,
          description,
          age_range
        )
      `)
      .eq("id", course.id)
      .single()

    if (fullCourseError) {
      return res.status(500).json({
        message: "Course created, but failed to load translations.",
        error: fullCourseError.message,
      })
    }

    const formattedCourse = formatCourse(fullCourse)

    await createActivityLog({
      adminId: req.admin.id,
      adminName: req.admin.full_name,
      action: "created_course",
      entityType: "course",
      entityId: course.id,
      entityLabel: fallbackName,
      oldData: null,
      newData: formattedCourse,
    })

    res.status(201).json(formattedCourse)
  } catch (error) {
    res.status(500).json({
      message: "Server error.",
      error: error.message,
    })
  }
})

router.patch("/courses/:id", async (req, res) => {
  try {
    const { id } = req.params
    const { translations } = req.body

    const allowedFields = [
      "category_id",
      "slug",
      "price",
      "currency",
      "seats_total",
      "registration_open",
      "enabled",
      "sort_order",
    ]

    const updates = {}

    for (const field of allowedFields) {
      if (field in req.body) updates[field] = req.body[field]
    }

    const { data: oldCourseRaw, error: oldError } = await supabase
      .from("courses")
      .select(`
        *,
        categories (
          id,
          name_ar,
          name_en,
          slug
        ),
        course_translations (
          language,
          name,
          description,
          age_range
        )
      `)
      .eq("id", id)
      .single()

    if (oldError || !oldCourseRaw) {
      return res.status(404).json({
        message: "Course not found.",
      })
    }

    const oldCourse = formatCourse(oldCourseRaw)

    if (translations) {
      const normalizedTranslations = normalizeTranslations(translations)

      updates.name =
        normalizedTranslations.ar.name ||
        normalizedTranslations.en.name ||
        oldCourse.name

      updates.description =
        normalizedTranslations.ar.description ||
        normalizedTranslations.en.description ||
        oldCourse.description ||
        null

      updates.age_range =
        normalizedTranslations.ar.age_range ||
        normalizedTranslations.en.age_range ||
        oldCourse.age_range ||
        null

      await upsertCourseTranslations(id, normalizedTranslations)
    }

    updates.updated_by = req.admin.id

    const { error: updateError } = await supabase
      .from("courses")
      .update(updates)
      .eq("id", id)

    if (updateError) {
      return res.status(500).json({
        message: "Failed to update course.",
        error: updateError.message,
      })
    }

    const { data: updatedCourseRaw, error: loadError } = await supabase
      .from("courses")
      .select(`
        *,
        categories (
          id,
          name_ar,
          name_en,
          slug
        ),
        course_translations (
          language,
          name,
          description,
          age_range
        )
      `)
      .eq("id", id)
      .single()

    if (loadError) {
      return res.status(500).json({
        message: "Course updated, but failed to reload.",
        error: loadError.message,
      })
    }

    const updatedCourse = formatCourse(updatedCourseRaw)

    await createActivityLog({
      adminId: req.admin.id,
      adminName: req.admin.full_name,
      action: "updated_course",
      entityType: "course",
      entityId: id,
      entityLabel:
        updatedCourse.translations?.ar?.name ||
        updatedCourse.translations?.en?.name ||
        updatedCourse.name ||
        oldCourse.name ||
        "Unknown course",
      oldData: oldCourse,
      newData: updatedCourse,
    })

    res.json(updatedCourse)
  } catch (error) {
    res.status(500).json({
      message: "Server error.",
      error: error.message,
    })
  }
})

router.delete("/courses/:id", async (req, res) => {
  try {
    const { id } = req.params

    const { data: oldCourseRaw, error: oldError } = await supabase
      .from("courses")
      .select(`
        *,
        course_translations (
          language,
          name,
          description,
          age_range
        )
      `)
      .eq("id", id)
      .single()

    if (oldError || !oldCourseRaw) {
      return res.status(404).json({
        message: "Course not found.",
      })
    }

    const oldCourse = formatCourse(oldCourseRaw)

    const { data: deletedCourse, error } = await supabase
      .from("courses")
      .update({
        enabled: false,
        deleted_at: new Date().toISOString(),
        updated_by: req.admin.id,
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      return res.status(500).json({
        message: "Failed to delete course.",
        error: error.message,
      })
    }

    await createActivityLog({
      adminId: req.admin.id,
      adminName: req.admin.full_name,
      action: "deleted_course",
      entityType: "course",
      entityId: id,
      entityLabel:
        oldCourse.translations?.ar?.name ||
        oldCourse.translations?.en?.name ||
        oldCourse.name ||
        "Unknown course",
      oldData: oldCourse,
      newData: deletedCourse,
    })

    res.json({
      message: "Course deleted successfully.",
      course: deletedCourse,
    })
  } catch (error) {
    res.status(500).json({
      message: "Server error.",
      error: error.message,
    })
  }
})

// =========================
// ADMINS - SUPER ADMIN ONLY
// =========================
router.get("/admins", requireSuperAdmin, async (req, res) => {
  const { data, error } = await supabase
    .from("admins")
    .select("id, full_name, email, role, enabled, created_at")
    .order("created_at", { ascending: false })

  if (error) {
    return res.status(500).json({
      message: "Failed to fetch admins.",
      error: error.message,
    })
  }

  res.json(data)
})

router.post("/admins", requireSuperAdmin, async (req, res) => {
  try {
    const { full_name, email, password, role } = req.body

    if (!full_name || !email || !password) {
      return res.status(400).json({
        message: "Full name, email, and password are required.",
      })
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const { data: newAdmin, error } = await supabase
      .from("admins")
      .insert({
        full_name,
        email,
        password_hash: passwordHash,
        role: role || "admin",
        enabled: true,
      })
      .select("id, full_name, email, role, enabled, created_at")
      .single()

    if (error) {
      return res.status(500).json({
        message: "Failed to create admin.",
        error: error.message,
      })
    }

    await createActivityLog({
      adminId: req.admin.id,
      adminName: req.admin.full_name,
      action: "created_admin",
      entityType: "admin",
      entityId: newAdmin.id,
      entityLabel: newAdmin.full_name || newAdmin.email,
      oldData: null,
      newData: newAdmin,
    })

    res.status(201).json(newAdmin)
  } catch (error) {
    res.status(500).json({
      message: "Server error.",
      error: error.message,
    })
  }
})

router.patch("/admins/:id", requireSuperAdmin, async (req, res) => {
  try {
    const { id } = req.params
    const { role, enabled } = req.body

    const updates = {}

    if (role) {
      if (!["admin", "super_admin"].includes(role)) {
        return res.status(400).json({ message: "Invalid role." })
      }

      updates.role = role
    }

    if (typeof enabled === "boolean") {
      updates.enabled = enabled
    }

    const { data: oldAdmin, error: oldError } = await supabase
      .from("admins")
      .select("id, full_name, email, role, enabled")
      .eq("id", id)
      .single()

    if (oldError || !oldAdmin) {
      return res.status(404).json({ message: "Admin not found." })
    }

    const { data: updatedAdmin, error } = await supabase
      .from("admins")
      .update(updates)
      .eq("id", id)
      .select("id, full_name, email, role, enabled")
      .single()

    if (error) {
      return res.status(500).json({
        message: "Failed to update admin.",
        error: error.message,
      })
    }

    await createActivityLog({
      adminId: req.admin.id,
      adminName: req.admin.full_name,
      action: "updated_admin",
      entityType: "admin",
      entityId: id,
      entityLabel: updatedAdmin.full_name || updatedAdmin.email || "Unknown admin",
      oldData: oldAdmin,
      newData: updatedAdmin,
    })

    res.json(updatedAdmin)
  } catch (error) {
    res.status(500).json({
      message: "Server error.",
      error: error.message,
    })
  }
})

// =========================
// ACTIVITY LOGS - SUPER ADMIN ONLY
// =========================
router.get("/activity-logs", requireSuperAdmin, async (req, res) => {
  const { data, error } = await supabase
    .from("activity_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200)

  if (error) {
    return res.status(500).json({
      message: "Failed to fetch activity logs.",
      error: error.message,
    })
  }

  res.json(data)
})

export default router
