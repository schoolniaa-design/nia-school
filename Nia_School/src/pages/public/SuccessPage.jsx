import { Link } from "react-router-dom"
import { useLanguage } from "../../context/language"

function SuccessPage() {
  const { t } = useLanguage()

  return (
    <section className="px-4 py-14 sm:px-6 md:py-20">
      <div className="mx-auto max-w-2xl rounded-lg border border-emerald-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-2xl font-black text-emerald-700">
          ✓
        </div>
        <h1 className="mt-5 text-3xl font-black text-blue-950">
          {t("success.title")}
        </h1>
        <p className="mt-3 leading-7 text-slate-600">{t("success.message")}</p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            to="/courses"
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-blue-950 px-6 py-3 font-extrabold text-white transition hover:bg-blue-900"
          >
            {t("success.viewCourses")}
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-slate-200 bg-white px-6 py-3 font-extrabold text-blue-950 transition hover:bg-slate-50"
          >
            {t("success.backHome")}
          </Link>
        </div>
      </div>
    </section>
  )
}

export default SuccessPage
