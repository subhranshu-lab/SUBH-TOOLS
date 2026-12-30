import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../out");
const port = Number(process.env.PORT ?? 4173);
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

createServer(async (request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }

  const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
  const directPath = path.resolve(root, relativePath);
  if (directPath !== root && !directPath.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  const candidates = [directPath];
  const segments = relativePath.split("/");
  const payloadName = segments.at(-1) ?? "";
  const payloadParts = payloadName.split(".");
  if (
    payloadParts[0] === "__next" &&
    payloadParts.length >= 4 &&
    payloadParts.at(-2) === "__PAGE__" &&
    payloadParts.at(-1) === "txt"
  ) {
    const payloadDirectories = [`${payloadParts[0]}.${payloadParts[1]}`, ...payloadParts.slice(2, -2)];
    const payloadFile = `${payloadParts.at(-2)}.${payloadParts.at(-1)}`;
    candidates.unshift(
      path.resolve(path.dirname(directPath), ...payloadDirectories, payloadFile),
    );
  }
  if (!path.extname(directPath)) {
    candidates.push(`${directPath}.html`, path.join(directPath, "index.html"));
  }

  for (const candidate of candidates) {
    try {
      if (!(await stat(candidate)).isFile()) continue;
      const body = await readFile(candidate);
      response.writeHead(200, {
        "content-type": contentTypes[path.extname(candidate)] ?? "application/octet-stream",
        "content-length": body.length,
        "cache-control": "no-cache",
      });
      response.end(body);
      return;
    } catch {
      // Try the next static-export URL shape.
    }
  }

  response.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Not found");
}).listen(port, "127.0.0.1", () => {
  process.stdout.write(`Serving out/ on http://127.0.0.1:${port}\n`);
});
