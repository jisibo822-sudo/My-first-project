import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const port = Number(process.env.PORT ?? 4173);
const publicRoot = "public";
const allowedRoots = [publicRoot, "src"];

const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
]);

const resolveRequestPath = (requestUrl) => {
  const url = new URL(requestUrl ?? "/", `http://localhost:${port}`);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname === "/") {
    return join(publicRoot, "index.html");
  }

  const normalizedPath = normalize(pathname).replace(/^([/\\])+/, "");

  for (const root of allowedRoots) {
    const candidate = join(root, normalizedPath.replace(new RegExp(`^${root}[/\\\\]?`), ""));

    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }

  return null;
};

const server = createServer((request, response) => {
  const filePath = resolveRequestPath(request.url);

  if (!filePath) {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  response.writeHead(200, {
    "content-type": contentTypes.get(extname(filePath)) ?? "text/plain; charset=utf-8",
  });
  createReadStream(filePath).pipe(response);
});

server.listen(port, () => {
  console.log(`Development server running at http://localhost:${port}`);
});
