import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { getCourses } from "../../services/api"
import { useLanguage } from "../../context/language"

function CoursesPage() {
  const { t, language } = useLanguage()
  const [searchParams] = useSearchParams()
  const selectedCategoryId = searchParams.get("categoryId")
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function loadCourses() {
      try {
        const data = await getCourses(language)
        setCourses(data)
      } catch {
        setError(t("courses.loadError"))
      } finally {
        setLoading(false)
      }
    }

    loadCourses()
  }, [language, t])

  const visibleCourses = selectedCategoryId
    ? courses.filter((course) => course.category_id === selectedCategoryId)
    : courses
  const isFilteredByCategory = Boolean(selectedCategoryId)

  const groupedCourses = visibleCourses.reduce((groups, course) => {
    const categoryName = course.categories?.name || t("courses.other")
    const categorySlug = course.categories?.slug || "other"

    if (!groups[categorySlug]) {
      groups[categorySlug] = {
        name: categoryName,
        courses: [],
      }
    }

    groups[categorySlug].courses.push(course)
    return groups
  }, {})

  if (loading) {
    return (
      <section className="px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="font-bold text-blue-900">{t("courses.loading")}</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-56 animate-pulse rounded-lg border border-slate-200 bg-white shadow-sm"
              />
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-lg border border-red-200 bg-red-50 p-5 font-bold text-red-700">
            {error}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="px-4 py-10 sm:px-6 md:py-14">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 max-w-3xl">
          <p className="font-extrabold text-sky-700">{t("courses.title")}</p>
          <h1 className="mt-2 text-3xl font-black text-blue-950 md:text-4xl">
            {t("courses.heading")}
          </h1>
          <p className="mt-3 leading-7 text-slate-600">{t("courses.subtitle")}</p>

          {isFilteredByCategory && (
            <Link
              to="/courses"
              className="mt-5 inline-flex min-h-12 items-center justify-center rounded-lg bg-blue-950 px-6 py-3 font-extrabold text-white transition hover:bg-blue-900"
            >
              {t("courses.viewAll")}
            </Link>
          )}
        </div>

        {Object.keys(groupedCourses).length === 0 && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
            <p className="font-bold text-slate-600">{t("courses.empty")}</p>
          </div>
        )}

        <div className="space-y-10">
          {Object.entries(groupedCourses).map(([categorySlug, category]) => (
            <div key={categorySlug}>
              <h2 className="mb-4 text-2xl font-black text-blue-900">
                {category.name}
              </h2>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {category.courses.map((course) => {
                  const totalSeats = Number(course.seats_total) || 0
                  const takenSeats = Number(course.seats_taken) || 0
                  const seatsLeft = totalSeats - takenSeats
                  const isFull = seatsLeft <= 0
                  const canRegister = course.registration_open && !isFull
                  const seatPercent =
                    totalSeats > 0
                      ? Math.min(100, Math.max(0, (takenSeats / totalSeats) * 100))
                      : 0

                  return (
                    <article
                      key={course.id}
                      className="flex h-full flex-col rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-xl font-black text-blue-950">
                          {course.name}
                        </h3>

                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-black ${
                            canRegister
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {canRegister
                            ? t("courses.available")
                            : t("courses.closed")}
                        </span>
                      </div>

                      <p className="mt-3 flex-1 leading-7 text-slate-600">
                        {course.description}
                      </p>

                      <div className="mt-5 space-y-3 border-y border-slate-100 py-4 text-sm text-slate-700">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-bold text-slate-500">
                            {t("courses.age")}
                          </span>
                          <span className="text-right font-bold text-blue-950">
                            {course.age_range || "-"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-bold text-slate-500">
                            {t("courses.price")}
                          </span>
                          <span className="text-right font-bold text-blue-950">
                            {course.price} {course.currency}
                          </span>
                        </div>
                        <div>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <span className="font-bold text-slate-500">
                              {t("courses.seatsLeft")}
                            </span>
                            <span className="text-right font-bold text-blue-950">
                              {Math.max(seatsLeft, 0)} / {totalSeats}
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-sky-500"
                              style={{ width: `${seatPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {canRegister ? (
                        <Link
                          to={`/register?course=${course.id}`}
                          className="mt-5 inline-flex min-h-12 items-center justify-center rounded-lg bg-amber-300 px-4 py-3 text-center font-extrabold text-blue-950 transition hover:bg-amber-200"
                        >
                          {t("courses.register_button")}
                        </Link>
                      ) : (
                        <span className="mt-5 inline-flex min-h-12 items-center justify-center rounded-lg bg-slate-100 px-4 py-3 text-center font-extrabold text-slate-500">
                          {t("courses.notAvailable")}
                        </span>
                      )}
                    </article>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default CoursesPage
