import { createReadStream, existsSync, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join, resolve } from "node:path"

const root = resolve("dist")
const port = Number(process.env.PORT || 4173)

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json; charset=utf-8",
}

createServer((request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host}`)
  let filePath = join(root, decodeURIComponent(requestUrl.pathname))

  if (!filePath.startsWith(root)) {
    response.writeHead(403)
    response.end("Forbidden")
    return
  }

  if (
    requestUrl.pathname === "/" ||
    !existsSync(filePath) ||
    statSync(filePath).isDirectory()
  ) {
    filePath = join(root, "index.html")
  }

  response.writeHead(200, {
    "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream",
  })
  createReadStream(filePath).pipe(response)
}).listen(port, "127.0.0.1", () => {
  console.log(`http://127.0.0.1:${port}/`)
})
