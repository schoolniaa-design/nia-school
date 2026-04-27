import express from "express"
import { supabase } from "../config/supabase.js"

const router = express.Router()

router.get("/", async (req, res) => {
  try {
    const requestedLang = req.query.lang || "ar"
    const lang = ["ar", "en"].includes(requestedLang) ? requestedLang : "ar"

    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("enabled", true)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true })

    if (error) {
      return res.status(500).json({
        message: "Failed to fetch categories.",
        error: error.message,
      })
    }

    const categories = data.map((category) => ({
      id: category.id,
      slug: category.slug,
      name:
        lang === "ar"
          ? category.name_ar || category.name || category.name_en || ""
          : category.name_en || category.name || category.name_ar || "",
      description:
        lang === "ar"
          ? category.description_ar ||
            category.description ||
            category.description_en ||
            ""
          : category.description_en ||
            category.description ||
            category.description_ar ||
            "",
      sort_order: category.sort_order,
    }))

    res.json(categories)
  } catch (error) {
    res.status(500).json({
      message: "Server error.",
      error: error.message,
    })
  }
})

export default router
