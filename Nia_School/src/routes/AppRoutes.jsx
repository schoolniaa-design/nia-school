import { Routes, Route } from "react-router-dom"

import PublicLayout from "../components/layout/PublicLayout"

import HomePage from "../pages/public/HomePage"
import CoursesPage from "../pages/public/CoursesPage"
import RegisterPage from "../pages/public/RegisterPage"
import SuccessPage from "../pages/public/SuccessPage"

import AdminLoginPage from "../pages/admin/AdminLoginPage"
import AdminDashboardPage from "../pages/admin/AdminDashboardPage"

function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/success" element={<SuccessPage />} />
      </Route>

      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<AdminDashboardPage />} />
    </Routes>
  )
}

export default AppRoutes