import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, request } from "node:http";
import { extname, resolve, sep } from "node:path";

const ROOT = resolve("out");
const PORT = 4173;
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

// Remplace nginx en test : /api/contact va au service de contact (scripts/fake-webhook.ts).
const CONTACT = { host: "127.0.0.1", port: 4176 };

createServer(async (req, res) => {
  if (req.url === "/api/contact") {
    req.pipe(
      request(
        { ...CONTACT, path: req.url, method: req.method, headers: req.headers },
        (upstream) => {
          res.writeHead(upstream.statusCode ?? 502, upstream.headers);
          upstream.pipe(res);
        },
      ).on("error", () => res.writeHead(502).end()),
    );
    return;
  }
  const headers = { "X-Content-Type-Options": "nosniff" };

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, headers).end();
    return;
  }

  let pathname: string;

  try {
    pathname = decodeURIComponent(
      new URL(req.url ?? "/", "http://localhost").pathname,
    );
  } catch {
    res.writeHead(400, headers).end();
    return;
  }
  if (pathname.endsWith("/")) pathname += "index.html";

  const file = resolve(ROOT, "." + pathname);
  if (!file.startsWith(ROOT + sep)) {
    res.writeHead(403, headers).end();
    return;
  }

  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- chemin validé contre ROOT juste au-dessus
    if (!(await stat(file)).isFile()) throw new Error("Not a file");
  } catch {
    res.writeHead(404, headers).end("Not Found");
    return;
  }

  res.writeHead(200, {
    ...headers,
    "content-type": TYPES[extname(file)] ?? "application/octet-stream",
  });
  if (req.method === "HEAD") res.end();
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- chemin validé contre ROOT plus haut
  else createReadStream(file).pipe(res);
}).listen(PORT, "127.0.0.1");
