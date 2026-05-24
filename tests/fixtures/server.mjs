import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";

const root = new URL(".", import.meta.url).pathname;
const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1:4173");
  const pathname = url.pathname === "/" ? "/library.html" : url.pathname;
  const filePath = join(root, pathname);
  const type = extname(filePath) === ".html" ? "text/html" : "text/plain";

  try {
    response.writeHead(200, { "content-type": type });
    response.end(await readFile(filePath));
  } catch {
    response.writeHead(404);
    response.end("not found");
  }
});

server.listen(4173, "127.0.0.1");
