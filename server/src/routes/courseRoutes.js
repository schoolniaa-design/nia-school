import express from "express"
import { supabase } from "../config/supabase.js"

const router = express.Router()

function getCategoryName(category, lang) {
  if (!category) return null

  if (lang === "ar") {
    return category.name_ar || category.name || category.name_en || ""
  }

  return category.name_en || category.name || category.name_ar || ""
}

router.get("/", async (req, res) => {
  try {
    const requestedLang = req.query.lang || "ar"
    const lang = ["ar", "en"].includes(requestedLang) ? requestedLang : "ar"

    const { data, error } = await supabase
      .from("courses")
      .select(`
        *,
        categories (
          id,
          name_ar,
          name_en,
          slug,
          enabled,
          sort_order
        ),
        course_translations (
          language,
          name,
          description,
          age_range
        )
      `)
      .eq("enabled", true)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true })

    if (error) {
      return res.status(500).json({
        message: "Failed to fetch courses",
        error: error.message,
      })
    }

    const courses = data
      .filter((course) => {
        if (!course.categories) return true
        return course.categories.enabled !== false
      })
      .map((course) => {
        const selectedTranslation = course.course_translations?.find(
          (translation) => translation.language === lang
        )

        const fallbackTranslation =
          course.course_translations?.find(
            (translation) => translation.language === "en"
          ) ||
          course.course_translations?.find(
            (translation) => translation.language === "ar"
          )

        const translation = selectedTranslation || fallbackTranslation

        const category = course.categories
          ? {
              ...course.categories,
              name: getCategoryName(course.categories, lang),
            }
          : null

        return {
          ...course,
          name: translation?.name || course.name,
          description: translation?.description || course.description,
          age_range: translation?.age_range || course.age_range,
          categories: category,
          translations: course.course_translations || [],
          course_translations: undefined,
        }
      })

    res.json(courses)
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    })
  }
})

export default router