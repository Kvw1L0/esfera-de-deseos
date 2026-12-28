/**
 * ============================================================================
 * Esfera de Deseos — Servidor Local & Proxy Seguro de Voz IA
 * ============================================================================
 * Sirve los archivos estáticos y expone:
 *   GET  /api/health -> Estado de proveedores IA configurados (sin exponer keys)
 *   POST /api/tts    -> Genera audio MP3 con ElevenLabs o OpenAI TTS
 *
 * Uso: node server.js (o npm start)
 */

const http = require("http");
const fs = require("fs");
const path = require("path");

// Cargar .env si existe
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (k && !process.env[k]) process.env[k] = v;
    }
  }
}

const PORT = Number(process.env.PORT || 3000);
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || "";
const ELEVENLABS_VOICE_ID = process.env.ELEVENLABS_VOICE_ID || "oQL5kq26ctJzupM0mJot";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const OPENAI_TTS_VOICE = process.env.OPENAI_TTS_VOICE || "onyx";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg"
};

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) reject(new Error("Payload too large"));
    });
    req.on("end", () => {
      try { resolve(JSON.parse(raw || "{}")); }
      catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}

async function generateElevenLabsAudio(text, voiceId) {
  const vid = voiceId || ELEVENLABS_VOICE_ID;
  const resp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(vid)}`, {
    method: "POST",
    headers: {
      "xi-api-key": ELEVENLABS_API_KEY,
      "Content-Type": "application/json",
      "Accept": "audio/mpeg"
    },
    body: JSON.stringify({
      text,
      model_id: "eleven_flash_v2_5",
      voice_settings: { stability: 0.5, similarity_boost: 0.78 }
    })
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`ElevenLabs ${resp.status}: ${errText.slice(0, 200)}`);
  }
  return Buffer.from(await resp.arrayBuffer());
}

async function generateOpenAIAudio(text, voice) {
  const resp = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "tts-1",
      voice: voice || OPENAI_TTS_VOICE,
      input: text,
      response_format: "mp3"
    })
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`OpenAI ${resp.status}: ${errText.slice(0, 200)}`);
  }
  return Buffer.from(await resp.arrayBuffer());
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (req.method === "GET" && urlPath === "/api/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      ok: true,
      elevenlabs: Boolean(ELEVENLABS_API_KEY),
      openai: Boolean(OPENAI_API_KEY)
    }));
    return;
  }

  if (req.method === "POST" && urlPath === "/api/tts") {
    try {
      const { text = "", provider = "auto", voiceId = "" } = await readJsonBody(req);
      const cleanText = String(text).trim().slice(0, 320);
      if (!cleanText) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Texto vacío" }));
        return;
      }

      let audioBuf = null;
      let usedProvider = "";

      if ((provider === "elevenlabs" || provider === "auto") && ELEVENLABS_API_KEY) {
        audioBuf = await generateElevenLabsAudio(cleanText, voiceId);
        usedProvider = "elevenlabs";
      } else if ((provider === "openai" || provider === "auto") && OPENAI_API_KEY) {
        audioBuf = await generateOpenAIAudio(cleanText, voiceId);
        usedProvider = "openai";
      } else {
        res.writeHead(501, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "No hay API key configurada en .env (ELEVENLABS_API_KEY o OPENAI_API_KEY)" }));
        return;
      }

      res.writeHead(200, {
        "Content-Type": "audio/mpeg",
        "X-TTS-Provider": usedProvider,
        "Cache-Control": "no-store"
      });
      res.end(audioBuf);
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  if (urlPath === "/api/wish") {
    const { handle, HttpError } = require("./lib/wish-service.cjs");
    try {
      req.body = await readJsonBody(req);
      const receipt = await handle(req);
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(receipt));
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 503;
      res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ error: err instanceof HttpError ? err.message : "El taller no está disponible." }));
    }
    return;
  }

  // Archivos estáticos: only public web assets, never .env, source server or dependencies.
  if (!/^\/(?:$|(?:index|admin|muro|pantalla(?:-ia)?)\.html$|(?:assets|css|js)\/)/.test(urlPath) ||
      urlPath.split("/").some(part => part === ".." || part.startsWith("."))) {
    res.writeHead(404); res.end("Not found"); return;
  }

  const safeRel = path.normalize(urlPath === "/" ? "/index.html" : urlPath).replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.join(__dirname, safeRel);
  if (!fullPath.startsWith(__dirname) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(fullPath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Esfera de Deseos lista en http://localhost:${PORT}`);
  console.log(`TTS ElevenLabs: ${ELEVENLABS_API_KEY ? "Configurado" : "No"} | OpenAI: ${OPENAI_API_KEY ? "Configurado" : "No"}`);
});
