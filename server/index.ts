import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  getCompanyQuotes,
  getQuotes,
  parseSecids,
  probeMarketCaps,
  type CompanyRequest,
} from "./quotes.ts";
import { searchStocks } from "./search.ts";
import { appendActivity, isValidActivity, readActivity } from "./activity.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const isProd = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT || (isProd ? 4173 : 5173));
const host = process.env.HOST || (isProd ? "0.0.0.0" : "127.0.0.1");

function sendJson(res: http.ServerResponse, status: number, body: unknown) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function handleApi(req: http.IncomingMessage, res: http.ServerResponse, url: URL) {
  if (req.method === "GET" && url.pathname === "/api/quotes") {
    try {
      const secids = parseSecids(url.searchParams.get("secids"));
      if (secids.length === 0) {
        sendJson(res, 400, { error: "请提供 secids" });
        return;
      }
      const data = await getQuotes(secids);
      sendJson(res, 200, data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "行情拉取失败";
      sendJson(res, 502, { error: message });
    }
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/company-quotes") {
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw || "{}") as { companies?: CompanyRequest[] };
      const companies = Array.isArray(body.companies) ? body.companies.slice(0, 80) : [];
      if (companies.length === 0) {
        sendJson(res, 400, { error: "请提供 companies" });
        return;
      }
      const data = await getCompanyQuotes(companies);
      sendJson(res, 200, data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "行情拉取失败";
      console.error("[company-quotes]", message);
      sendJson(res, 502, { error: message });
    }
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/search") {
    try {
      const q = url.searchParams.get("q") ?? "";
      const hits = await searchStocks(q, 8);
      sendJson(res, 200, { items: hits });
    } catch (err) {
      const message = err instanceof Error ? err.message : "搜索失败";
      sendJson(res, 502, { error: message });
    }
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/activity") {
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw || "{}") as unknown;
      if (!isValidActivity(body)) {
        sendJson(res, 400, { error: "无效的操作记录" });
        return;
      }
      const ip =
        (typeof req.headers["x-forwarded-for"] === "string"
          ? req.headers["x-forwarded-for"].split(",")[0]?.trim()
          : null) ||
        req.socket.remoteAddress ||
        undefined;
      appendActivity({
        ...body,
        ip,
        ua: typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : undefined,
      });
      sendJson(res, 200, { ok: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : "写入失败";
      sendJson(res, 500, { error: message });
    }
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/activity") {
    try {
      const limit = Math.min(Number(url.searchParams.get("limit") || 50) || 50, 200);
      sendJson(res, 200, { items: readActivity(limit) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "读取失败";
      sendJson(res, 500, { error: message });
    }
    return;
  }

  sendJson(res, 404, { error: "not found" });
}

async function startDev() {
  const { createServer: createViteServer } = await import("vite");
  const vite = await createViteServer({
    root,
    server: { middlewareMode: true },
    appType: "custom",
  });

  const server = http.createServer((req, res) => {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (url.pathname.startsWith("/api/")) {
      void handleApi(req, res, url);
      return;
    }

    vite.middlewares(req, res, () => {
      void (async () => {
        try {
          const pageUrl = req.url || "/";
          const templatePath = path.join(root, "index.html");
          let template = await fs.promises.readFile(templatePath, "utf-8");
          template = await vite.transformIndexHtml(pageUrl, template);
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          res.end(template);
        } catch (err) {
          vite.ssrFixStacktrace(err as Error);
          console.error(err);
          res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
          res.end(err instanceof Error ? err.message : String(err));
        }
      })();
    });
  });

  server.listen(port, host, () => {
    console.log(`开发服务 http://${host}:${port}`);
  });
}

function startProd() {
  const dist = path.join(root, "dist");
  const server = http.createServer((req, res) => {
    void (async () => {
      try {
        const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
        if (url.pathname.startsWith("/api/")) {
          await handleApi(req, res, url);
          return;
        }

        let filePath = path.join(dist, url.pathname === "/" ? "index.html" : url.pathname);
        if (!filePath.startsWith(dist)) {
          res.writeHead(403).end();
          return;
        }
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          filePath = path.join(dist, "index.html");
        }
        const ext = path.extname(filePath);
        const types: Record<string, string> = {
          ".html": "text/html; charset=utf-8",
          ".js": "text/javascript; charset=utf-8",
          ".css": "text/css; charset=utf-8",
          ".svg": "image/svg+xml",
          ".json": "application/json",
          ".jpg": "image/jpeg",
          ".jpeg": "image/jpeg",
          ".png": "image/png",
          ".webp": "image/webp",
          ".gif": "image/gif",
          ".ico": "image/x-icon",
        };
        res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream" });
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        console.error(err);
        res.writeHead(500).end("server error");
      }
    })();
  });

  server.listen(port, host, () => {
    console.log(`生产服务 http://${host}:${port}`);
  });
}

async function start() {
  try {
    await probeMarketCaps();
  } catch (err) {
    console.warn("[probe] 启动探测失败（继续启动）:", err);
  }

  if (!isProd) {
    await startDev();
    return;
  }
  startProd();
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
