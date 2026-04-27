const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

async function parseResponse(response, fallbackMessage) {
  const contentType = response.headers.get("content-type") || ""
  const data = contentType.includes("application/json")
    ? await response.json()
    : null

  if (!response.ok) {
    throw new Error(data?.message || fallbackMessage)
  }

  return data
}

function getAdminToken() {
  return localStorage.getItem("adminToken")
}

function getAuthHeaders() {
  const token = getAdminToken()

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

// =========================
// PUBLIC
// =========================

export async function getCourses(language = "ar") {
  const response = await fetch(`${API_URL}/courses?lang=${language}`)

  return parseResponse(response, "Failed to fetch courses")
}

export async function getCategories(language = "ar") {
  const response = await fetch(`${API_URL}/categories?lang=${language}`)

  return parseResponse(response, "Failed to fetch categories")
}

export async function createRegistration(formData) {
  const response = await fetch(`${API_URL}/registrations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(formData),
  })

  return parseResponse(response, "Failed to create registration")
}

// =========================
// ADMIN AUTH
// =========================

export async function adminLogin(email, password) {
  const response = await fetch(`${API_URL}/admin/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  })

  const data = await parseResponse(response, "Login failed")

  localStorage.setItem("adminToken", data.token)
  localStorage.setItem("adminUser", JSON.stringify(data.admin))

  return data
}

export function adminLogout() {
  localStorage.removeItem("adminToken")
  localStorage.removeItem("adminUser")
}

export function getSavedAdmin() {
  const admin = localStorage.getItem("adminUser")
  return admin ? JSON.parse(admin) : null
}

// =========================
// ADMIN REGISTRATIONS
// =========================

export async function getAdminRegistrations() {
  const response = await fetch(`${API_URL}/admin/registrations`, {
    headers: getAuthHeaders(),
  })

  return parseResponse(response, "Failed to fetch registrations")
}

export async function updateRegistration(id, updates) {
  const response = await fetch(`${API_URL}/admin/registrations/${id}`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify(updates),
  })

  return parseResponse(response, "Failed to update registration")
}

// =========================
// ADMIN COURSES
// =========================

export async function getAdminCourses() {
  const response = await fetch(`${API_URL}/admin/courses`, {
    headers: getAuthHeaders(),
  })

  return parseResponse(response, "Failed to fetch admin courses")
}

export async function createAdminCourse(courseData) {
  const response = await fetch(`${API_URL}/admin/courses`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(courseData),
  })

  return parseResponse(response, "Failed to create course")
}

export async function updateAdminCourse(id, updates) {
  const response = await fetch(`${API_URL}/admin/courses/${id}`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify(updates),
  })

  return parseResponse(response, "Failed to update course")
}

export async function deleteAdminCourse(id) {
  const response = await fetch(`${API_URL}/admin/courses/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  })

  return parseResponse(response, "Failed to delete course")
}

// =========================
// ADMIN CATEGORIES
// =========================

export async function getAdminCategories() {
  const response = await fetch(`${API_URL}/admin/categories`, {
    headers: getAuthHeaders(),
  })

  return parseResponse(response, "Failed to fetch categories")
}

export async function createAdminCategory(categoryData) {
  const response = await fetch(`${API_URL}/admin/categories`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(categoryData),
  })

  return parseResponse(response, "Failed to create category")
}

export async function updateAdminCategory(id, updates) {
  const response = await fetch(`${API_URL}/admin/categories/${id}`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify(updates),
  })

  return parseResponse(response, "Failed to update category")
}

export async function deleteAdminCategory(id) {
  const response = await fetch(`${API_URL}/admin/categories/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  })

  return parseResponse(response, "Failed to delete category")
}

// =========================
// SUPER ADMIN
// =========================

export async function getAdmins() {
  const response = await fetch(`${API_URL}/admin/admins`, {
    headers: getAuthHeaders(),
  })

  return parseResponse(response, "Failed to fetch admins")
}

export async function createAdmin(adminData) {
  const response = await fetch(`${API_URL}/admin/admins`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(adminData),
  })

  return parseResponse(response, "Failed to create admin")
}

export async function updateAdmin(id, updates) {
  const response = await fetch(`${API_URL}/admin/admins/${id}`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify(updates),
  })

  return parseResponse(response, "Failed to update admin")
}

export async function getActivityLogs() {
  const response = await fetch(`${API_URL}/admin/activity-logs`, {
    headers: getAuthHeaders(),
  })

  return parseResponse(response, "Failed to fetch activity logs")
}
