import { useCallback, useEffect, useMemo, useState } from "react"
import { appConfig } from "../config/appConfig"
import { LanguageContext } from "./language"
import { translations } from "../utils/translations"

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem("language") || appConfig.defaultLanguage || "ar"
  })

  useEffect(() => {
    localStorage.setItem("language", language)

    document.documentElement.lang = language
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr"
  }, [language])

  const t = useCallback((key) => {
    return translations[language]?.[key] || translations.en?.[key] || key
  }, [language])

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t,
      isArabic: language === "ar",
    }),
    [language, t]
  )

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}
