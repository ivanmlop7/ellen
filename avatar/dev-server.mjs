#!/usr/bin/env node
/**
 * Same-origin static + reverse proxy for Ellen avatar.
 * Avoids browser CORS against agent-sdk serve.
 * Proxies VoiceStudio TTS so the API key never reaches the browser.
 *
 *   ELLEN_AGENT_URL=http://127.0.0.1:8765 AVATAR_PORT=8788 node avatar/dev-server.mjs
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const PORT = Number(process.env.AVATAR_PORT || 8788);
const AGENT = (process.env.ELLEN_AGENT_URL || "http://127.0.0.1:8765").replace(
  /\/$/,
  "",
);

loadEnvFile(path.join(ROOT, ".env.voicestudio"));

const VOICE = (
  process.env.VOICESTUDIO_URL ||
  `http://127.0.0.1:${process.env.VOICESTUDIO_PORT || 3900}`
).replace(/\/$/, "");
const VOICE_KEY = process.env.OMNIVOICE_API_KEY || "";
const VOICE_MODEL = process.env.VOICESTUDIO_MODEL || "omnivoice";
const VOICE_VOICE = process.env.VOICESTUDIO_VOICE || "alloy";
const VOICE_INSTRUCT =
  process.env.VOICESTUDIO_INSTRUCT || "female, calm, clear spanish";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
  ".md": "text/plain; charset=utf-8",
  ".vrm": "model/gltf-binary",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
};

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  const text = fs.readFileSync(file, "utf8");
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

function send(res, status, body, type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
  res.end(body);
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(new URL(req.url, "http://local").pathname);
  if (urlPath === "/") urlPath = "/index.html";
  const file = path.normalize(path.join(ROOT, urlPath));
  if (!file.startsWith(ROOT)) {
    send(res, 403, "forbidden");
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      send(res, 404, "not found");
      return;
    }
    send(res, 200, data, TYPES[path.extname(file)] || "application/octet-stream");
  });
}

function proxyAgent(req, res) {
  const target = new URL(req.url, AGENT);
  const headers = { ...req.headers, host: target.host };
  delete headers["origin"];
  const upstream = http.request(
    {
      protocol: target.protocol,
      hostname: target.hostname,
      port: target.port,
      path: target.pathname + target.search,
      method: req.method,
      headers,
    },
    (up) => {
      res.writeHead(up.statusCode || 502, up.headers);
      up.pipe(res);
    },
  );
  upstream.on("error", (err) => {
    send(
      res,
      502,
      `Agent proxy error: ${err.message}. Is Ellen serve running at ${AGENT}?`,
    );
  });
  req.pipe(upstream);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function ttsHealth(_req, res) {
  try {
    const up = await fetch(`${VOICE}/health`, {
      signal: AbortSignal.timeout(4000),
    });
    const text = await up.text();
    send(
      res,
      up.ok ? 200 : 503,
      JSON.stringify({
        ok: up.ok,
        voicestudio: VOICE,
        status: up.status,
        body: text.slice(0, 500),
        keyConfigured: Boolean(VOICE_KEY),
      }),
      "application/json; charset=utf-8",
    );
  } catch (err) {
    send(
      res,
      503,
      JSON.stringify({
        ok: false,
        voicestudio: VOICE,
        error: err instanceof Error ? err.message : String(err),
        keyConfigured: Boolean(VOICE_KEY),
      }),
      "application/json; charset=utf-8",
    );
  }
}

async function ttsProxy(req, res) {
  if (!VOICE_KEY) {
    send(
      res,
      503,
      JSON.stringify({
        error: "OMNIVOICE_API_KEY missing (avatar/.env.voicestudio)",
      }),
      "application/json; charset=utf-8",
    );
    return;
  }

  let payload;
  try {
    const raw = await readBody(req);
    payload = raw.length ? JSON.parse(raw.toString("utf8")) : {};
  } catch {
    send(res, 400, JSON.stringify({ error: "invalid JSON" }), "application/json");
    return;
  }

  const input = typeof payload.input === "string" ? payload.input.trim() : "";
  if (!input) {
    send(res, 400, JSON.stringify({ error: "input required" }), "application/json");
    return;
  }

  const body = {
    model: payload.model || VOICE_MODEL,
    voice: payload.voice || VOICE_VOICE,
    input,
    response_format: payload.response_format || "wav",
    instructions: payload.instructions || VOICE_INSTRUCT,
  };

  try {
    const up = await fetch(`${VOICE}/v1/audio/speech`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${VOICE_KEY}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(180_000),
    });

    const buf = Buffer.from(await up.arrayBuffer());
    if (!up.ok) {
      send(
        res,
        up.status >= 400 && up.status < 600 ? up.status : 502,
        buf.length
          ? buf
          : Buffer.from(JSON.stringify({ error: `VoiceStudio HTTP ${up.status}` })),
        up.headers.get("content-type") || "application/json; charset=utf-8",
      );
      return;
    }

    const ctype = up.headers.get("content-type") || "audio/wav";
    res.writeHead(200, {
      "content-type": ctype,
      "cache-control": "no-store",
      "x-tts-engine": "voicestudio",
    });
    res.end(buf);
  } catch (err) {
    send(
      res,
      502,
      JSON.stringify({
        error: err instanceof Error ? err.message : String(err),
        hint: `Is VoiceStudio up at ${VOICE}?`,
      }),
      "application/json; charset=utf-8",
    );
  }
}

const server = http.createServer((req, res) => {
  const p = new URL(req.url, "http://local").pathname;
  if (p === "/tts/health") {
    void ttsHealth(req, res);
    return;
  }
  if (p === "/tts" && req.method === "POST") {
    void ttsProxy(req, res);
    return;
  }
  if (
    p.startsWith("/v1/") ||
    p === "/playground" ||
    p.startsWith("/playground/") ||
    p === "/docs" ||
    p.startsWith("/docs/")
  ) {
    proxyAgent(req, res);
    return;
  }
  serveStatic(req, res);
});

server.listen(PORT, "127.0.0.1", () => {
  process.stdout.write(
    `Ellen avatar  http://127.0.0.1:${PORT}/\n` +
      `proxy →       ${AGENT}\n` +
      `tts →         ${VOICE} (key ${VOICE_KEY ? "set" : "MISSING"})\n`,
  );
});
