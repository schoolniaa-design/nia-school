import dotenv from "dotenv"
dotenv.config()

import express from "express"
import cors from "cors"

const app = express()

app.use(cors())
app.use(express.json())

app.get("/", (req, res) => {
  res.json({
    message: "NIA School API is running",
  })
})

// Dynamically import routes after dotenv is configured
const { default: courseRoutes } = await import("./routes/courseRoutes.js")
const { default: registrationRoutes } = await import("./routes/registrationRoutes.js")
const { default: categoriesRoutes } = await import("./routes/categoriesRoutes.js")
const { default: adminRoutes } = await import("./routes/adminRoutes.js")

app.use("/api/courses", courseRoutes)
app.use("/api/registrations", registrationRoutes)
app.use("/api/categories", categoriesRoutes)
app.use("/api/admin", adminRoutes)

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})