import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { createRegistration, getCourses } from "../../services/api"
import { useLanguage } from "../../context/language"

function RegisterPage() {
  const { t, language } = useLanguage()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const selectedCourseId = searchParams.get("course")

  const [courses, setCourses] = useState([])
  const [loadingCourses, setLoadingCourses] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  const [formData, setFormData] = useState({
    course_id: selectedCourseId || "",
    student_full_name: "",
    student_birth_date: "",
    student_gender: "",
    student_school_level: "",
    student_address: "",
    guardian_name: "",
    guardian_phone: "",
    emergency_phone: "",
    medical_notes: "",
    special_needs: "",
  })

  useEffect(() => {
    async function loadCourses() {
      try {
        const data = await getCourses(language)
        setCourses(data)

        if (!selectedCourseId && data.length > 0) {
          setFormData((prev) => ({
            ...prev,
            course_id: data[0].id,
          }))
        }
      } catch {
        setError(t("register.loadError"))
      } finally {
        setLoadingCourses(false)
      }
    }

    loadCourses()
  }, [language, selectedCourseId, t])

  function handleChange(event) {
    const { name, value } = event.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError("")
    setSubmitting(true)

    try {
      await createRegistration(formData)
      navigate("/success")
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loadingCourses) {
    return (
      <section className="px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <p className="font-bold text-blue-900">{t("register.loading")}</p>
        </div>
      </section>
    )
  }

  const labelClass = "mb-2 block text-sm font-extrabold text-slate-700"
  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-800 focus:ring-4 focus:ring-sky-100"

  return (
    <section className="px-4 py-10 sm:px-6 md:py-14">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 max-w-3xl">
          <p className="font-extrabold text-sky-700">{t("register.title")}</p>
          <h1 className="mt-2 text-3xl font-black text-blue-950 md:text-4xl">
            {t("register.heading")}
          </h1>
          <p className="mt-3 leading-7 text-slate-600">{t("register.subtitle")}</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
        >
          {error && (
            <div className="m-5 rounded-lg border border-red-200 bg-red-50 p-4 font-semibold text-red-700">
              {error}
            </div>
          )}

          <div className="border-b border-slate-100 p-5">
            <h2 className="text-xl font-black text-blue-950">
              {t("register.courseSection")}
            </h2>
            <div className="mt-4">
              <label className={labelClass}>{t("register.course")} *</label>
              <select
                name="course_id"
                value={formData.course_id}
                onChange={handleChange}
                required
                className={inputClass}
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name} - {course.price} {course.currency}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-6 p-5">
            <div>
              <h2 className="text-xl font-black text-blue-950">
                {t("register.studentSection")}
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>
                  {t("register.studentFullName")} *
                </label>
                <input
                  name="student_full_name"
                  value={formData.student_full_name}
                  onChange={handleChange}
                  required
                  className={inputClass}
                  placeholder={t("register.studentFullNamePlaceholder")}
                />
              </div>

              <div>
                <label className={labelClass}>{t("register.birthDate")}</label>
                <input
                  type="date"
                  name="student_birth_date"
                  value={formData.student_birth_date}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>{t("register.gender")}</label>
                <select
                  name="student_gender"
                  value={formData.student_gender}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">{t("register.selectGender")}</option>
                  <option value="male">{t("register.male")}</option>
                  <option value="female">{t("register.female")}</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>{t("register.schoolLevel")}</label>
                <input
                  name="student_school_level"
                  value={formData.student_school_level}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder={t("register.schoolLevelPlaceholder")}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>{t("register.address")}</label>
              <input
                name="student_address"
                value={formData.student_address}
                onChange={handleChange}
                className={inputClass}
                placeholder={t("register.addressPlaceholder")}
              />
            </div>
          </div>

          <div className="space-y-6 border-t border-slate-100 p-5">
            <div>
              <h2 className="text-xl font-black text-blue-950">
                {t("register.guardianSection")}
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>{t("register.guardianName")}</label>
                <input
                  name="guardian_name"
                  value={formData.guardian_name}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder={t("register.guardianNamePlaceholder")}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {t("register.guardianPhone")} *
                </label>
                <input
                  name="guardian_phone"
                  value={formData.guardian_phone}
                  onChange={handleChange}
                  required
                  className={inputClass}
                  placeholder={t("register.phonePlaceholder")}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>{t("register.emergencyPhone")}</label>
              <input
                name="emergency_phone"
                value={formData.emergency_phone}
                onChange={handleChange}
                className={inputClass}
                placeholder={t("register.emergencyPhonePlaceholder")}
              />
            </div>
          </div>

          <div className="space-y-6 border-t border-slate-100 p-5">
            <h2 className="text-xl font-black text-blue-950">
              {t("register.notesSection")}
            </h2>

            <div>
              <label className={labelClass}>{t("register.medicalNotes")}</label>
              <textarea
                name="medical_notes"
                value={formData.medical_notes}
                onChange={handleChange}
                rows="3"
                className={inputClass}
                placeholder={t("register.medicalNotesPlaceholder")}
              />
            </div>

            <div>
              <label className={labelClass}>{t("register.specialNeeds")}</label>
              <textarea
                name="special_needs"
                value={formData.special_needs}
                onChange={handleChange}
                rows="3"
                className={inputClass}
                placeholder={t("register.specialNeedsPlaceholder")}
              />
            </div>
          </div>

          <div className="border-t border-slate-100 bg-slate-50 p-5">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-amber-300 px-6 py-4 font-extrabold text-blue-950 shadow-sm transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? t("register.submitting") : t("register.submit")}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}

export default RegisterPage
