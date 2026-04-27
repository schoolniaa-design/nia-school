import { useEffect, useState } from "react"
import { useLanguage } from "../../context/language"

function isStandaloneDisplay() {
  if (typeof window === "undefined") {
    return false
  }

  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  )
}

function InstallAppButton() {
  const { t } = useLanguage()
  const [installPrompt, setInstallPrompt] = useState(null)
  const [installed, setInstalled] = useState(() => isStandaloneDisplay())

  useEffect(() => {
    function handleBeforeInstallPrompt(event) {
      event.preventDefault()
      setInstallPrompt(event)
      setInstalled(false)
    }

    function handleInstalled() {
      setInstallPrompt(null)
      setInstalled(true)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.addEventListener("appinstalled", handleInstalled)

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
      window.removeEventListener("appinstalled", handleInstalled)
    }
  }, [])

  async function handleInstall() {
    if (!installPrompt) {
      return
    }

    await installPrompt.prompt()
    const choice = await installPrompt.userChoice

    if (choice.outcome === "accepted") {
      setInstallPrompt(null)
    }
  }

  if (installed || !installPrompt) {
    return null
  }

  return (
    <button
      type="button"
      onClick={handleInstall}
      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-amber-300 bg-amber-300 px-3 py-2 text-sm font-extrabold text-blue-950 shadow-sm transition hover:bg-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-950"
    >
      <svg
        aria-hidden="true"
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      >
        <path d="M12 3v12" />
        <path d="m7 10 5 5 5-5" />
        <path d="M5 21h14" />
      </svg>
      {t("pwa.install")}
    </button>
  )
}

export default InstallAppButton
