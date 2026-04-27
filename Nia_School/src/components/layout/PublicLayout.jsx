import { useState } from "react"
import { Link, NavLink, Outlet } from "react-router-dom"
import { useLanguage } from "../../context/language"
import InstallAppButton from "../ui/InstallAppButton"
import LanguageSwitcher from "../ui/LanguageSwitcher"

function PublicLayout() {
  const { t } = useLanguage()
  const [menuOpen, setMenuOpen] = useState(false)

  const navLinks = [
    { to: "/", label: t("nav.home") },
    { to: "/courses", label: t("nav.courses") },
    { to: "/register", label: t("nav.register") },
  ]

  const navClass = ({ isActive }) =>
    [
      "rounded-lg px-3 py-2 text-sm font-bold transition",
      isActive
        ? "bg-blue-950 text-white shadow-sm"
        : "text-slate-700 hover:bg-sky-50 hover:text-blue-950",
    ].join(" ")

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="flex min-w-0 items-center gap-3"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-blue-950 text-sm font-black text-amber-300 shadow-sm">
              NIA
            </span>
            <span className="min-w-0">
              <span className="block truncate text-lg font-extrabold text-blue-950 sm:text-xl">
                {t("footer.school_name")}
              </span>
              <span className="hidden text-xs font-bold text-sky-700 sm:block">
                {t("layout.tagline")}
              </span>
            </span>
          </Link>

          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label={t("nav.primary")}
          >
            {navLinks.map((link) => (
              <NavLink key={link.to} to={link.to} className={navClass}>
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <LanguageSwitcher />
            <InstallAppButton />
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="grid h-11 w-11 place-items-center rounded-lg border border-slate-200 bg-white text-blue-950 shadow-sm md:hidden"
            aria-label={t("nav.menu")}
            aria-expanded={menuOpen}
          >
            <span className="flex h-5 w-5 flex-col justify-center gap-1.5">
              <span className="block h-0.5 rounded-full bg-current" />
              <span className="block h-0.5 rounded-full bg-current" />
              <span className="block h-0.5 rounded-full bg-current" />
            </span>
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-200 bg-white md:hidden">
            <div className="mx-auto max-w-6xl px-4 py-4">
              <nav className="grid gap-2" aria-label={t("nav.primary")}>
                {navLinks.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    className={navClass}
                  >
                    {link.label}
                  </NavLink>
                ))}
              </nav>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <LanguageSwitcher />
                <InstallAppButton />
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="min-h-[calc(100vh-220px)]">
        <Outlet />
      </main>

      <footer className="mt-14 border-t border-blue-800 bg-blue-950 text-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-lg font-extrabold">{t("footer.school_name")}</p>
            <p className="mt-1 max-w-xl text-sm text-sky-100">
              {t("footer.description")}
            </p>
          </div>

          <nav className="flex flex-wrap gap-3 text-sm font-bold text-sky-100">
            {navLinks.map((link) => (
              <Link key={link.to} to={link.to} className="hover:text-amber-300">
                {link.label}
              </Link>
            ))}
          </nav>

          <p className="text-sm text-sky-100 md:col-span-2">
            {t("footer.copyright")}
          </p>
        </div>
      </footer>
    </div>
  )
}

export default PublicLayout
