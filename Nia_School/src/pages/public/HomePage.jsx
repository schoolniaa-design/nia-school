import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import { useLanguage } from "../../context/language"
import { getCategories } from "../../services/api"
import heroImage from "../../assets/hero.png"

function HomePage() {
  const { t, language } = useLanguage()
  const [categories, setCategories] = useState([])
  const [loadingCategories, setLoadingCategories] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadCategories() {
      try {
        setLoadingCategories(true)
        const data = await getCategories(language)
        if (!cancelled) {
          setCategories(data)
        }
      } catch (error) {
        console.error("Failed to load categories", error)
      } finally {
        if (!cancelled) {
          setLoadingCategories(false)
        }
      }
    }

    loadCategories()

    return () => {
      cancelled = true
    }
  }, [language])

  const categoryAccents = [
    "bg-sky-100 text-sky-800",
    "bg-emerald-100 text-emerald-800",
    "bg-amber-100 text-amber-800",
    "bg-rose-100 text-rose-800",
  ]

  return (
    <>
      <section className="relative isolate overflow-hidden bg-blue-950 text-white">
        <img
          src={heroImage}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-blue-950/75" />

        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <div className="max-w-3xl">
            <p className="mb-4 inline-flex rounded-lg bg-amber-300 px-3 py-1 text-sm font-extrabold text-blue-950">
              {t("home.badge")}
            </p>

            <h1 className="text-4xl font-black leading-tight sm:text-5xl md:text-6xl">
              {t("home.title")}
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-8 text-sky-50">
              {t("home.description")}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/register"
                className="inline-flex min-h-12 items-center justify-center rounded-lg bg-amber-300 px-6 py-3 text-center font-extrabold text-blue-950 shadow-sm transition hover:bg-amber-200"
              >
                {t("home.startRegistration")}
              </Link>

              <Link
                to="/courses"
                className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/40 bg-white/10 px-6 py-3 text-center font-extrabold text-white backdrop-blur transition hover:bg-white/20"
              >
                {t("home.viewCourses")}
              </Link>
            </div>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-2xl font-black text-amber-200">4+</p>
              <p className="mt-1 text-sm font-bold text-sky-50">
                {t("home.statPrograms")}
              </p>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-2xl font-black text-amber-200">24/7</p>
              <p className="mt-1 text-sm font-bold text-sky-50">
                {t("home.statRegistration")}
              </p>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-2xl font-black text-amber-200">2</p>
              <p className="mt-1 text-sm font-bold text-sky-50">
                {t("home.statLanguages")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 md:py-14">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="text-sm font-extrabold text-sky-700">
              {t("home.programsAvailable")}
            </p>
            <h2 className="mt-2 text-3xl font-black text-blue-950">
              {t("home.programsHeading")}
            </h2>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {loadingCategories ? (
              <div className="col-span-full rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                {t("courses.loading")}
              </div>
            ) : categories.length > 0 ? (
              categories.map((category, index) => (
                <Link
                  key={category.id}
                  to={`/courses?categoryId=${category.id}`}
                  className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-lg text-sm font-black ${categoryAccents[index % categoryAccents.length]}`}
                  >
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-extrabold text-blue-950">
                    {category.name}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {category.description}
                  </p>
                </Link>
              ))
            ) : (
              <div className="col-span-full rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                {t("courses.empty")}
              </div>
            )}
          </div>

          <div className="mt-10 flex justify-center">
            <Link
              to="/courses"
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-blue-950 px-6 py-3 font-extrabold text-white transition hover:bg-blue-900"
            >
              {t("home.viewAllCourses")}
            </Link>
          </div>

          <div className="mt-10 rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:flex md:items-center md:justify-between md:gap-6">
            <div>
              <h2 className="text-2xl font-black text-blue-950">
                {t("home.ctaTitle")}
              </h2>
              <p className="mt-2 max-w-2xl text-slate-600">
                {t("home.ctaDescription")}
              </p>
            </div>
            <Link
              to="/register"
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-blue-950 px-6 py-3 text-center font-extrabold text-white transition hover:bg-blue-900 md:mt-0 md:w-auto"
            >
              {t("home.startRegistration")}
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

export default HomePage
