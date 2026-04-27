import dotenv from "dotenv"
import bcrypt from "bcryptjs"
import { createClient } from "@supabase/supabase-js"

dotenv.config()

const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("SUPABASE_URL:", supabaseUrl ? "Loaded" : "Missing")
  console.error(
    "SUPABASE_SERVICE_ROLE_KEY:",
    supabaseServiceKey ? "Loaded" : "Missing"
  )
  throw new Error("Missing Supabase environment variables")
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

const fullName = "Super Admin"
const email = "admin@niaschool.com"
const password = "Admin123456"

async function createSuperAdmin() {
  try {
    const { data: existingAdmin } = await supabase
      .from("admins")
      .select("id, email")
      .eq("email", email)
      .maybeSingle()

    if (existingAdmin) {
      console.log("Super admin already exists:", email)
      process.exit(0)
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const { data, error } = await supabase
      .from("admins")
      .insert({
        full_name: fullName,
        email,
        password_hash: passwordHash,
        role: "super_admin",
        enabled: true,
      })
      .select("id, full_name, email, role")
      .single()

    if (error) throw error

    console.log("Super admin created successfully:")
    console.log(data)
    console.log("")
    console.log("Email:", email)
    console.log("Password:", password)
  } catch (error) {
    console.error("Failed to create super admin:")
    console.error(error.message)
    process.exit(1)
  }
}

createSuperAdmin()