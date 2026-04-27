import { useCallback, useEffect, useMemo, useState } from "react"
import { useLanguage } from "../../context/language"
import LanguageSwitcher from "../../components/ui/LanguageSwitcher"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

function AdminDashboardPage() {
  const { t, isArabic } = useLanguage()
  const [admin] = useState(() => {
    const savedAdmin = localStorage.getItem("adminUser")
    return savedAdmin ? JSON.parse(savedAdmin) : null
  })
  const [activeTab, setActiveTab] = useState("registrations")

  const [registrations, setRegistrations] = useState([])
  const [courses, setCourses] = useState([])
  const [categories, setCategories] = useState([])
  const [admins, setAdmins] = useState([])
  const [logs, setLogs] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const categoryLabel = (cat) =>
    isArabic ? cat.name_ar || cat.name_en : cat.name_en || cat.name_ar

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [paymentFilter, setPaymentFilter] = useState("all")

  const [selectedRegistration, setSelectedRegistration] = useState(null)
  const [editingRegistration, setEditingRegistration] = useState(null)

  const [editingCourse, setEditingCourse] = useState(null)
  const [editingCategory, setEditingCategory] = useState(null)
  const [newAdmin, setNewAdmin] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "admin",
  })

  const token = useMemo(() => localStorage.getItem("adminToken"), [])
  const isSuperAdmin = admin?.role === "super_admin"

  const authHeaders = useCallback(() => {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    }
  }, [token])

  const apiRequest = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...authHeaders(),
        ...(options.headers || {}),
      },
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || data.message || "Request failed")
    }

    return data
  }, [authHeaders])

  const logout = useCallback(() => {
    localStorage.removeItem("adminToken")
    localStorage.removeItem("adminUser")
    window.location.href = "/admin/login"
  }, [])

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true)

      const registrationsData = await apiRequest("/admin/registrations")
      const coursesData = await apiRequest("/admin/courses")
      const categoriesData = await apiRequest("/admin/categories")

      setRegistrations(registrationsData)
      setCourses(coursesData)
      setCategories(categoriesData)

      const savedAdmin = JSON.parse(localStorage.getItem("adminUser") || "{}")

      if (savedAdmin.role === "super_admin") {
        const adminsData = await apiRequest("/admin/admins")
        const logsData = await apiRequest("/admin/activity-logs")

        setAdmins(adminsData)
        setLogs(logsData)
      }
    } catch (err) {
      if (err.message.toLowerCase().includes("unauthorized")) {
        logout()
        return
      }

      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [apiRequest, logout])

  useEffect(() => {
    if (!token) {
      window.location.href = "/admin/login"
      return
    }

    let cancelled = false

    queueMicrotask(() => {
      if (!cancelled) {
        loadDashboard()
      }
    })

    return () => {
      cancelled = true
    }
  }, [loadDashboard, token])

  async function updateRegistration(id, updates) {
    try {
      const updated = await apiRequest(`/admin/registrations/${id}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      })

      setRegistrations((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
      )

      setEditingRegistration(null)
      setSelectedRegistration(null)
    } catch (err) {
      alert(err.message)
    }
  }

  async function saveCourse(course) {
    try {
      if (course.id) {
        const updated = await apiRequest(`/admin/courses/${course.id}`, {
          method: "PATCH",
          body: JSON.stringify(course),
        })

        setCourses((prev) =>
          prev.map((item) => (item.id === course.id ? updated : item))
        )
      } else {
        const created = await apiRequest("/admin/courses", {
          method: "POST",
          body: JSON.stringify(course),
        })

        setCourses((prev) => [created, ...prev])
      }

      setEditingCourse(null)
    } catch (err) {
      alert(err.message)
    }
  }

  async function deleteCourse(id) {
    const confirmed = confirm("Delete this course?")

    if (!confirmed) return

    try {
      await apiRequest(`/admin/courses/${id}`, {
        method: "DELETE",
      })

      setCourses((prev) => prev.filter((course) => course.id !== id))
    } catch (err) {
      alert(err.message)
    }
  }

  async function createAdmin(event) {
    event.preventDefault()

    try {
      const created = await apiRequest("/admin/admins", {
        method: "POST",
        body: JSON.stringify(newAdmin),
      })

      setAdmins((prev) => [created, ...prev])

      setNewAdmin({
        full_name: "",
        email: "",
        password: "",
        role: "admin",
      })
    } catch (err) {
      alert(err.message)
    }
  }

  async function updateAdmin(id, updates) {
    try {
      const updated = await apiRequest(`/admin/admins/${id}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      })

      setAdmins((prev) =>
        prev.map((admin) => (admin.id === id ? updated : admin))
      )
    } catch (err) {
      alert(err.message)
    }
  }

  const filteredRegistrations = useMemo(() => {
    return registrations.filter((registration) => {
      const text = `${registration.student_full_name || ""} ${
        registration.guardian_name || ""
      } ${registration.guardian_phone || ""} ${
        registration.courses?.name || ""
      }`.toLowerCase()

      const matchesSearch = text.includes(search.toLowerCase())

      const matchesStatus =
        statusFilter === "all" || registration.status === statusFilter

      const matchesPayment =
        paymentFilter === "all" ||
        registration.payment_status === paymentFilter

      return matchesSearch && matchesStatus && matchesPayment
    })
  }, [registrations, search, statusFilter, paymentFilter])

  if (loading) {
    return <div className="p-6 font-bold text-blue-900">{t("admin.dashboard.loading")}</div>
  }

  if (error) {
    return <div className="p-6 font-bold text-red-600">{error}</div>
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-blue-950">
              {t("admin.dashboard.title")}
            </h1>
            <p className="text-gray-600 mt-1">
              {t("admin.dashboard.welcome")}{admin?.full_name} ({admin?.role})
            </p>
          </div>

          <div className="flex gap-3 items-center">
            <LanguageSwitcher />
            <button
              onClick={logout}
              className="bg-red-100 text-red-700 font-bold px-4 py-2 rounded-xl"
            >
              {t("admin.dashboard.logout")}
            </button>
          </div>
        </header>

        <div className="flex flex-wrap gap-2 mb-6">
          <TabButton label={t("admin.tabs.registrations")} tab="registrations" activeTab={activeTab} setActiveTab={setActiveTab} />
          <TabButton label={t("admin.tabs.courses")} tab="courses" activeTab={activeTab} setActiveTab={setActiveTab} />
          <TabButton
            label={t("admin.tabs.categories")}
            tab="categories"
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />

          {isSuperAdmin && (
            <>
              <TabButton label={t("admin.tabs.admins")} tab="admins" activeTab={activeTab} setActiveTab={setActiveTab} />
              <TabButton label={t("admin.tabs.activityLogs")} tab="logs" activeTab={activeTab} setActiveTab={setActiveTab} />
            </>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          <Stat title="Total Registrations" value={registrations.length} />
          <Stat
            title="Pending"
            value={registrations.filter((r) => r.status === "pending").length}
          />
          <Stat
            title="Unpaid"
            value={
              registrations.filter((r) => r.payment_status === "unpaid").length
            }
          />
        </div>

        {activeTab === "registrations" && (
          <section className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b space-y-4">
              <h2 className="text-xl font-bold text-blue-950">
                {t("admin.registrations.title")}
              </h2>

              <div className="grid md:grid-cols-3 gap-3">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("admin.registrations.search")}
                  className="border rounded-xl px-4 py-3"
                />

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="border rounded-xl px-4 py-3"
                >
                  <option value="all">{t("admin.registrations.filter")}</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>

                <select
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value)}
                  className="border rounded-xl px-4 py-3"
                >
                  <option value="all">{t("admin.registrations.filterPayment")}</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-sm">
                <thead className="bg-blue-950 text-white">
                  <tr>
                    <th className="text-left p-4">{t("admin.registrations.student")}</th>
                    <th className="text-left p-4">{t("admin.registrations.guardian")}</th>
                    <th className="text-left p-4">{t("admin.registrations.phone")}</th>
                    <th className="text-left p-4">{t("admin.registrations.course")}</th>
                    <th className="text-left p-4">{t("admin.registrations.status")}</th>
                    <th className="text-left p-4">{t("admin.registrations.payment")}</th>
                    <th className="text-left p-4">Date</th>
                    <th className="text-left p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRegistrations.map((registration) => (
                    <tr key={registration.id} className="border-b align-top">
                      <td className="p-4 font-bold text-blue-950">
                        {registration.student_full_name}
                      </td>

                      <td className="p-4">
                        {registration.guardian_name || "-"}
                      </td>

                      <td className="p-4">{registration.guardian_phone}</td>

                      <td className="p-4">
                        <div className="font-semibold">
                          {registration.courses?.name || "-"}
                        </div>
                        <div className="text-xs text-gray-500">
                          {registration.courses?.categories?.[isArabic ? "name_ar" : "name_en"] || registration.courses?.categories?.name || ""}
                        </div>
                      </td>

                      <td className="p-4">
                        <StatusBadge value={registration.status} />
                      </td>

                      <td className="p-4">
                        <PaymentBadge value={registration.payment_status} />
                      </td>

                      <td className="p-4">
                        {new Date(registration.created_at).toLocaleDateString()}
                      </td>

                      <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() =>
                              setSelectedRegistration(registration)
                            }
                            className="bg-gray-100 px-3 py-1 rounded font-bold"
                          >
                            {t("admin.registrations.view")}
                          </button>

                          <button
                            onClick={() =>
                              setEditingRegistration(registration)
                            }
                            className="bg-blue-100 text-blue-700 px-3 py-1 rounded font-bold"
                          >
                            {t("admin.registrations.edit")}
                          </button>

                          <button
                            onClick={() =>
                              updateRegistration(registration.id, {
                                status: "approved",
                              })
                            }
                            className="bg-green-100 text-green-700 px-3 py-1 rounded font-bold"
                          >
                            {t("admin.registrations.approve")}
                          </button>

                          <button
                            onClick={() =>
                              updateRegistration(registration.id, {
                                status: "rejected",
                              })
                            }
                            className="bg-red-100 text-red-700 px-3 py-1 rounded font-bold"
                          >
                            {t("admin.registrations.reject")}
                          </button>

                          <button
                            onClick={() =>
                              updateRegistration(registration.id, {
                                payment_status:
                                  registration.payment_status === "paid"
                                    ? "unpaid"
                                    : "paid",
                              })
                            }
                            className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded font-bold"
                          >
                            {registration.payment_status === "paid"
                              ? "Unpaid"
                              : "Paid"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredRegistrations.length === 0 && (
                    <tr>
                      <td className="p-6 text-center text-gray-500" colSpan="8">
                        No registrations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "courses" && (
          <section className="bg-white rounded-2xl shadow-sm p-5">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl font-bold text-blue-950">{t("admin.courses.title")}</h2>

              <button
                onClick={() =>
                  setEditingCourse({
                    slug: "",
                    price: 0,
                    currency: "DZD",
                    seats_total: 0,
                    registration_open: true,
                    enabled: true,
                    sort_order: 0,
                    translations: {
                      ar: {
                        name: "",
                        description: "",
                        age_range: "",
                      },
                      en: {
                        name: "",
                        description: "",
                        age_range: "",
                      },
                    },
                  })
                }
                className="bg-blue-950 text-white px-4 py-2 rounded-xl font-bold"
              >
                {t("admin.courses.add")}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead className="bg-blue-950 text-white">
                  <tr>
                    <th className="text-left p-4">Name</th>
                    <th className="text-left p-4">Price</th>
                    <th className="text-left p-4">Seats</th>
                    <th className="text-left p-4">Registration</th>
                    <th className="text-left p-4">Enabled</th>
                    <th className="text-left p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {courses.map((course) => (
                    <tr key={course.id} className="border-b">
                      <td className="p-4">
                        <div className="font-bold text-blue-950">
                          {course.translations?.ar?.name || course.name || "-"}
                        </div>
                        <div className="text-xs text-gray-500">
                          {course.translations?.en?.name || "-"}
                        </div>
                      </td>
                      <td className="p-4">
                        {course.price} {course.currency}
                      </td>
                      <td className="p-4">
                        {course.seats_taken || 0} / {course.seats_total}
                      </td>
                      <td className="p-4">
                        {course.registration_open ? "Open" : "Closed"}
                      </td>
                      <td className="p-4">
                        {course.enabled ? "Yes" : "No"}
                      </td>
                      <td className="p-4 flex gap-2">
                        <button
                          onClick={() => setEditingCourse(course)}
                          className="bg-blue-100 text-blue-700 px-3 py-1 rounded font-bold"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteCourse(course.id)}
                          className="bg-red-100 text-red-700 px-3 py-1 rounded font-bold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "categories" && (
          <section className="bg-white rounded-2xl shadow-sm p-5">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl font-bold text-blue-950">
                {t("admin.tabs.categories")}
              </h2>

              <button
                onClick={() =>
                  setEditingCategory({
                    slug: "",
                    name_ar: "",
                    name_en: "",
                    description_ar: "",
                    description_en: "",
                    enabled: true,
                    sort_order: categories.length + 1,
                  })
                }
                className="bg-blue-950 text-white px-4 py-2 rounded-xl font-bold"
              >
                Add Category
              </button>
            </div>

            <table className="w-full text-sm">
              <thead className="bg-blue-950 text-white">
                <tr>
                  <th className="p-4 text-left">Name</th>
                  <th className="p-4 text-left">Slug</th>
                  <th className="p-4 text-left">Order</th>
                  <th className="p-4 text-left">Actions</th>
                </tr>
              </thead>

              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id} className="border-b">
                    <td className="p-4 font-bold">{categoryLabel(cat)}</td>
                    <td className="p-4">{cat.slug}</td>
                    <td className="p-4">{cat.sort_order}</td>

                    <td className="p-4 flex gap-2">
                      <button
                        onClick={() => setEditingCategory(cat)}
                        className="bg-blue-100 text-blue-700 px-3 py-1 rounded font-bold"
                      >
                        Edit
                      </button>

                      <button
                        onClick={async () => {
                          await apiRequest(`/admin/categories/${cat.id}`, {
                            method: "DELETE",
                          })
                          setCategories((prev) =>
                            prev.filter((c) => c.id !== cat.id)
                          )
                        }}
                        className="bg-red-100 text-red-700 px-3 py-1 rounded font-bold"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {activeTab === "admins" && isSuperAdmin && (
          <section className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="text-xl font-bold text-blue-950 mb-5">
              Admins
            </h2>

            <form onSubmit={createAdmin} className="grid md:grid-cols-4 gap-3 mb-6">
              <input
                value={newAdmin.full_name}
                onChange={(e) =>
                  setNewAdmin({ ...newAdmin, full_name: e.target.value })
                }
                placeholder="Full name"
                required
                className="border rounded-xl px-4 py-3"
              />

              <input
                value={newAdmin.email}
                onChange={(e) =>
                  setNewAdmin({ ...newAdmin, email: e.target.value })
                }
                placeholder="Email"
                type="email"
                required
                className="border rounded-xl px-4 py-3"
              />

              <input
                value={newAdmin.password}
                onChange={(e) =>
                  setNewAdmin({ ...newAdmin, password: e.target.value })
                }
                placeholder="Password"
                type="password"
                required
                className="border rounded-xl px-4 py-3"
              />

              <button className="bg-blue-950 text-white rounded-xl font-bold">
                Add Admin
              </button>
            </form>

            <div className="space-y-3">
              {admins.map((item) => (
                <div
                  key={item.id}
                  className="border rounded-xl p-4 flex justify-between"
                >
                  <div>
                    <p className="font-bold">{item.full_name}</p>
                    <p className="text-gray-600 text-sm">{item.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-blue-900">{item.role}</span>
                    <button
                      onClick={() =>
                        updateAdmin(item.id, {
                          role:
                            item.role === "super_admin"
                              ? "admin"
                              : "super_admin",
                        })
                      }
                      className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded font-bold"
                    >
                      {item.role === "super_admin"
                        ? "Make Admin"
                        : "Make Super Admin"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === "logs" && isSuperAdmin && (
          <section className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="text-xl font-bold text-blue-950 mb-5">
              Activity Logs
            </h2>

            <div className="space-y-3">
              {logs.map((log) => (
                <div key={log.id} className="border rounded-xl p-4">
                  <p className="font-bold text-blue-950">
                    {log.admin_name} — {log.action}
                  </p>

                  <p className="text-sm text-gray-700 font-semibold">
                    Target: {log.entity_label || log.entity_id || "Unknown"}
                  </p>

                  <p className="text-sm text-gray-600 mb-3">
                    {log.entity_type} • {new Date(log.created_at).toLocaleString()}
                  </p>

                  {log.changes && Object.keys(log.changes).length > 0 ? (
                    <div className="bg-gray-50 rounded-xl p-3 space-y-2">
                      {Object.entries(log.changes).map(([field, change]) => (
                        <div key={field} className="text-sm">
                          <span className="font-bold text-blue-950">{field}</span>
                          <div className="text-gray-700">
                            From:{" "}
                            <span className="font-semibold">
                              {String(change.from ?? "-")}
                            </span>
                          </div>
                          <div className="text-gray-700">
                            To:{" "}
                            <span className="font-semibold">
                              {String(change.to ?? "-")}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">
                      No field changes recorded.
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {selectedRegistration && (
        <DetailsModal
          registration={selectedRegistration}
          onClose={() => setSelectedRegistration(null)}
        />
      )}

      {editingRegistration && (
        <RegistrationEditModal
          registration={editingRegistration}
          courses={courses}
          onClose={() => setEditingRegistration(null)}
          onSave={updateRegistration}
        />
      )}

      {editingCourse && (
        <CourseEditModal
          course={editingCourse}
          categories={categories}
          categoryLabel={categoryLabel}
          onClose={() => setEditingCourse(null)}
          onSave={saveCourse}
        />
      )}

      {editingCategory && (
        <CategoryModal
          category={editingCategory}
          onClose={() => setEditingCategory(null)}
          onSave={async (cat) => {
            if (cat.id) {
              const updated = await apiRequest(`/admin/categories/${cat.id}`, {
                method: "PATCH",
                body: JSON.stringify(cat),
              })

              setCategories(prev =>
                prev.map(c => (c.id === cat.id ? updated : c))
              )
            } else {
              const created = await apiRequest("/admin/categories", {
                method: "POST",
                body: JSON.stringify(cat),
              })

              setCategories(prev => [created, ...prev])
            }

            setEditingCategory(null)
          }}
        />
      )}
    </div>
  )
}

function TabButton({ label, tab, activeTab, setActiveTab }) {
  return (
    <button
      onClick={() => setActiveTab(tab)}
      className={`px-4 py-2 rounded-xl font-bold ${
        activeTab === tab
          ? "bg-blue-950 text-white"
          : "bg-white text-blue-950"
      }`}
    >
      {label}
    </button>
  )
}

function Stat({ title, value }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-5">
      <p className="text-gray-500 text-sm">{title}</p>
      <p className="text-3xl font-extrabold text-blue-950">{value}</p>
    </div>
  )
}

function StatusBadge({ value }) {
  const styles = {
    approved: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700",
    pending: "bg-yellow-100 text-yellow-700",
  }

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold ${styles[value]}`}>
      {value}
    </span>
  )
}

function PaymentBadge({ value }) {
  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-bold ${
        value === "paid"
          ? "bg-blue-100 text-blue-700"
          : "bg-gray-100 text-gray-700"
      }`}
    >
      {value}
    </span>
  )
}

function DetailsModal({ registration, onClose }) {
  return (
    <Modal title="Student Details" onClose={onClose}>
      <div className="grid md:grid-cols-2 gap-3 text-sm">
        {Object.entries(registration).map(([key, value]) => {
          if (typeof value === "object") return null

          return (
            <div key={key} className="border rounded-xl p-3">
              <p className="text-gray-500">{key}</p>
              <p className="font-bold">{value || "-"}</p>
            </div>
          )
        })}
      </div>
    </Modal>
  )
}

function RegistrationEditModal({ registration, courses, onClose, onSave }) {
  const [form, setForm] = useState(registration)

  function change(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <Modal title="Edit Registration" onClose={onClose}>
      <div className="grid md:grid-cols-2 gap-3">
        <Input label="Student Name" value={form.student_full_name} onChange={(v) => change("student_full_name", v)} />
        <Input label="Birth Date" type="date" value={form.student_birth_date || ""} onChange={(v) => change("student_birth_date", v)} />
        <Input label="School Level" value={form.student_school_level || ""} onChange={(v) => change("student_school_level", v)} />
        <Input label="Address" value={form.student_address || ""} onChange={(v) => change("student_address", v)} />
        <Input label="Guardian Name" value={form.guardian_name || ""} onChange={(v) => change("guardian_name", v)} />
        <Input label="Guardian Phone" value={form.guardian_phone || ""} onChange={(v) => change("guardian_phone", v)} />
        <Input label="Emergency Phone" value={form.emergency_phone || ""} onChange={(v) => change("emergency_phone", v)} />

        <div>
          <label className="font-bold text-sm">Course</label>
          <select
            value={form.course_id || ""}
            onChange={(e) => change("course_id", e.target.value)}
            className="w-full border rounded-xl px-4 py-3 mt-1"
          >
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>
        </div>

        <Textarea label="Medical Notes" value={form.medical_notes || ""} onChange={(v) => change("medical_notes", v)} />
        <Textarea label="Special Needs" value={form.special_needs || ""} onChange={(v) => change("special_needs", v)} />
      </div>

      <button
        onClick={() => onSave(form.id, form)}
        className="mt-5 w-full bg-blue-950 text-white py-3 rounded-xl font-bold"
      >
        Save Changes
      </button>
    </Modal>
  )
}

function CourseEditModal({ course, categories, categoryLabel, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    ...course,
    translations: {
      ar: {
        name: course.translations?.ar?.name || course.name || "",
        description:
          course.translations?.ar?.description || course.description || "",
        age_range: course.translations?.ar?.age_range || course.age_range || "",
      },
      en: {
        name: course.translations?.en?.name || "",
        description: course.translations?.en?.description || "",
        age_range: course.translations?.en?.age_range || "",
      },
    },
  }))

  function change(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function changeTranslation(language, field, value) {
    setForm((prev) => ({
      ...prev,
      translations: {
        ...prev.translations,
        [language]: {
          ...prev.translations[language],
          [field]: value,
        },
      },
    }))
  }

  function handleSave() {
    const payload = {
      id: form.id,
      category_id: form.category_id || null,
      slug: form.slug,
      price: Number(form.price || 0),
      currency: form.currency || "DZD",
      seats_total: Number(form.seats_total || 0),
      registration_open: Boolean(form.registration_open),
      enabled: Boolean(form.enabled),
      sort_order: Number(form.sort_order || 0),
      translations: form.translations,
    }

    onSave(payload)
  }

  return (
    <Modal title={form.id ? "Edit Course" : "Add Course"} onClose={onClose}>
      <div>
        <div className="space-y-6">
        <div className="border rounded-2xl p-4 bg-blue-50">
          <h3 className="text-lg font-extrabold text-blue-950 mb-4">
            Arabic Content
          </h3>

          <div className="grid md:grid-cols-2 gap-3">
            <Input
              label="Course Name AR"
              value={form.translations.ar.name}
              onChange={(v) => changeTranslation("ar", "name", v)}
            />

            <Input
              label="Age Range AR"
              value={form.translations.ar.age_range}
              onChange={(v) => changeTranslation("ar", "age_range", v)}
            />

            <div className="md:col-span-2">
              <Textarea
                label="Description AR"
                value={form.translations.ar.description}
                onChange={(v) => changeTranslation("ar", "description", v)}
              />
            </div>
          </div>
        </div>

        <div className="border rounded-2xl p-4 bg-gray-50">
          <h3 className="text-lg font-extrabold text-blue-950 mb-4">
            English Content
          </h3>

          <div className="grid md:grid-cols-2 gap-3">
            <Input
              label="Course Name EN"
              value={form.translations.en.name}
              onChange={(v) => changeTranslation("en", "name", v)}
            />

            <Input
              label="Age Range EN"
              value={form.translations.en.age_range}
              onChange={(v) => changeTranslation("en", "age_range", v)}
            />

            <div className="md:col-span-2">
              <Textarea
                label="Description EN"
                value={form.translations.en.description}
                onChange={(v) => changeTranslation("en", "description", v)}
              />
            </div>
          </div>
        </div>

        <div className="border rounded-2xl p-4">
          <h3 className="text-lg font-extrabold text-blue-950 mb-4">
            Course Settings
          </h3>

          <div className="grid md:grid-cols-2 gap-3">
            <Input
              label="Slug"
              value={form.slug || ""}
              onChange={(v) => change("slug", v)}
            />

            <Input
              label="Price"
              type="number"
              value={form.price || 0}
              onChange={(v) => change("price", Number(v))}
            />

            <Input
              label="Currency"
              value={form.currency || "DZD"}
              onChange={(v) => change("currency", v)}
            />

            <Input
              label="Seats Total"
              type="number"
              value={form.seats_total || 0}
              onChange={(v) => change("seats_total", Number(v))}
            />

            <Input
              label="Sort Order"
              type="number"
              value={form.sort_order || 0}
              onChange={(v) => change("sort_order", Number(v))}
            />

            <div>
              <label className="font-bold text-sm">Category</label>
              <select
                value={form.category_id || ""}
                onChange={(e) => change("category_id", e.target.value)}
                className="w-full border rounded-xl px-4 py-3 mt-1"
              >
                <option value="">Select category</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {categoryLabel(cat)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3 pt-6">
            <label className="flex gap-2 font-bold">
              <input
                type="checkbox"
                checked={Boolean(form.registration_open)}
                onChange={(e) =>
                  change("registration_open", e.target.checked)
                }
              />
              Registration Open
            </label>

            <label className="flex gap-2 font-bold">
              <input
                type="checkbox"
                checked={Boolean(form.enabled)}
                onChange={(e) => change("enabled", e.target.checked)}
              />
              Enabled
            </label>
          </div>
          </div>
        </div>
      </div>

      <button
        onClick={handleSave}
        className="mt-5 w-full bg-blue-950 text-white py-3 rounded-xl font-bold"
      >
        Save Course
      </button>
    </Modal>
  )
}

function CategoryModal({ category, onClose, onSave }) {
  const [form, setForm] = useState({
    slug: "",
    name_ar: "",
    name_en: "",
    description_ar: "",
    description_en: "",
    enabled: true,
    sort_order: 0,
    ...category,
  })

  function change(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <Modal title={form.id ? "Edit Category" : "Add Category"} onClose={onClose}>
      <div className="grid gap-3">
        <Input
          label="Arabic Name"
          value={form.name_ar || ""}
          onChange={(v) => change("name_ar", v)}
        />

        <Input
          label="English Name"
          value={form.name_en || ""}
          onChange={(v) => change("name_en", v)}
        />

        <Input
          label="Arabic Description"
          value={form.description_ar || ""}
          onChange={(v) => change("description_ar", v)}
        />

        <Input
          label="English Description"
          value={form.description_en || ""}
          onChange={(v) => change("description_en", v)}
        />

        <Input
          label="Slug"
          value={form.slug || ""}
          onChange={(v) => change("slug", v)}
        />

        <Input
          label="Sort Order"
          type="number"
          value={form.sort_order ?? 0}
          onChange={(v) => change("sort_order", Number(v))}
        />

        <label className="flex items-center gap-2 font-bold text-blue-950">
          <input
            type="checkbox"
            checked={Boolean(form.enabled)}
            onChange={(e) => change("enabled", e.target.checked)}
          />
          Enabled
        </label>

        <button
          onClick={() => onSave(form)}
          className="bg-blue-950 text-white px-4 py-3 rounded-xl font-bold"
        >
          Save Category
        </button>
      </div>
    </Modal>
  )
}

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/40 p-4 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6">
        <div className="flex justify-between mb-5">
          <h2 className="text-2xl font-bold text-blue-950">{title}</h2>
          <button onClick={onClose} className="font-bold text-red-600">
            Close
          </button>
        </div>

        {children}
      </div>
    </div>
  )
}

function Input({ label, value, onChange, type = "text" }) {
  return (
    <div>
      <label className="font-bold text-sm">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border rounded-xl px-4 py-3 mt-1"
      />
    </div>
  )
}

function Textarea({ label, value, onChange }) {
  return (
    <div>
      <label className="font-bold text-sm">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows="3"
        className="w-full border rounded-xl px-4 py-3 mt-1"
      />
    </div>
  )
}

export default AdminDashboardPage
