import { useLanguage } from "../../context/language"

function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage()

  return (
    <div className="flex min-h-10 items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
      <button
        type="button"
        onClick={() => setLanguage("ar")}
        className={`rounded-md px-3 py-1.5 text-sm font-bold transition ${
          language === "ar"
            ? "bg-blue-950 text-white"
            : "text-slate-600 hover:bg-slate-100"
        }`}
      >
        {t("language.arabic")}
      </button>

      <button
        type="button"
        onClick={() => setLanguage("en")}
        className={`rounded-md px-3 py-1.5 text-sm font-bold transition ${
          language === "en"
            ? "bg-blue-950 text-white"
            : "text-slate-600 hover:bg-slate-100"
        }`}
      >
        {t("language.english")}
      </button>
    </div>
  )
}

export default LanguageSwitcher
