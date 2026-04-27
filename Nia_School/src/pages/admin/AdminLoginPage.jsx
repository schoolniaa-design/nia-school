import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useLanguage } from "../../context/language"
import LanguageSwitcher from "../../components/ui/LanguageSwitcher"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

function AdminLoginPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(event) {
    event.preventDefault()
    setError("")
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Login failed")
      }

      localStorage.setItem("adminToken", data.token)
      localStorage.setItem("adminUser", JSON.stringify(data.admin))

      navigate("/admin")
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full">
        <div className="flex justify-end mb-4">
          <LanguageSwitcher />
        </div>

        <h1 className="text-2xl font-bold text-blue-900">
          {t("admin.login.title")}
        </h1>

        <p className="mt-2 text-gray-600">
          {t("admin.login.subtitle")}
        </p>

        {error && (
          <div className="mt-5 bg-red-50 text-red-700 font-semibold p-4 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block font-bold text-gray-700 mb-2">
              {t("admin.login.email")}
            </label>

            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="w-full border rounded-xl px-4 py-3"
              placeholder={t("admin.login.emailPlaceholder")}
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-2">
              {t("admin.login.password")}
            </label>

            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="w-full border rounded-xl px-4 py-3"
              placeholder={t("admin.login.passwordPlaceholder")}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-950 text-white font-extrabold px-6 py-4 rounded-xl disabled:opacity-60"
          >
            {loading ? t("admin.login.submitting") : t("admin.login.submit")}
          </button>
        </form>
      </div>
    </div>
  )
}

export default AdminLoginPage
