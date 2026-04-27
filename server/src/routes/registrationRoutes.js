import express from "express"
import { supabase } from "../config/supabase.js"

const router = express.Router()

router.post("/", async (req, res) => {
  try {
    const {
      course_id,
      student_full_name,
      student_birth_date,
      student_gender,
      student_school_level,
      student_address,
      guardian_name,
      guardian_phone,
      emergency_phone,
      medical_notes,
      special_needs,
    } = req.body

    if (!course_id || !student_full_name || !guardian_phone) {
      return res.status(400).json({
        message: "Course, student name, and guardian phone are required.",
      })
    }

    const { data: course, error: courseError } = await supabase
      .from("courses")
      .select("id, seats_total, seats_taken, registration_open, enabled")
      .eq("id", course_id)
      .single()

    if (courseError || !course) {
      return res.status(404).json({
        message: "Course not found.",
      })
    }

    if (!course.enabled || !course.registration_open) {
      return res.status(400).json({
        message: "Registration is closed for this course.",
      })
    }

    if (course.seats_taken >= course.seats_total) {
      return res.status(400).json({
        message: "This course is full.",
      })
    }

    const { data: registration, error: registrationError } = await supabase
      .from("registrations")
      .insert({
        course_id,
        student_full_name,
        student_birth_date: student_birth_date || null,
        student_gender: student_gender || null,
        student_school_level: student_school_level || null,
        student_address: student_address || null,
        guardian_name: guardian_name || null,
        guardian_phone,
        emergency_phone: emergency_phone || null,
        medical_notes: medical_notes || null,
        special_needs: special_needs || null,
        status: "pending",
        payment_status: "unpaid",
      })
      .select()
      .single()

    if (registrationError) {
      return res.status(500).json({
        message: "Failed to create registration.",
        error: registrationError.message,
      })
    }

    await supabase
      .from("courses")
      .update({
        seats_taken: course.seats_taken + 1,
      })
      .eq("id", course_id)

    res.status(201).json({
      message: "Registration created successfully.",
      registration,
    })
  } catch (error) {
    res.status(500).json({
      message: "Server error.",
      error: error.message,
    })
  }
})

export default router