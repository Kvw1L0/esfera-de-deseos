"use strict";
const { createHmac, createHash } = require("node:crypto");

// Public participants may only submit a letter; never send status, paths, or commands.
const blocked = new Set("idiota estupido estupida imbecil mierda puta puto weon weona huevon huevona conchetumare ctm maricon culiao culiada cabron pendejo pendeja verga chucha fuck shit bitch asshole".split(" "));
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function containsBlocked(text) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .split(/[^\p{L}\p{N}]+/u).some(word => blocked.has(word));
}
function validate(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some(key => !["author", "message", "paper", "requestId"].includes(key))) {
    throw new HttpError(400, "Carta inválida.");
  }
  const { author, message, paper, requestId } = body;
  if (typeof author !== "string" || typeof message !== "string" ||
      author.length > 36 || message.length > 140 ||
      !Number.isInteger(paper) || paper < 0 || paper > 5 ||
      typeof requestId !== "string" || !/^[0-9a-f]{32}$/.test(requestId)) {
    throw new HttpError(400, "Revisa el nombre, el mensaje y el papel.");
  }
  const cleanAuthor = author.trim().replace(/\s+/g, " ");
  const cleanMessage = message.trim().replace(/\s+/g, " ");
  if (!cleanAuthor || !cleanMessage) throw new HttpError(400, "Escribe un nombre y un deseo.");
  if (containsBlocked(cleanAuthor) || containsBlocked(cleanMessage)) {
    throw new HttpError(422, "Revisa las palabras de tu carta.");
  }
  return { author: cleanAuthor, message: cleanMessage, paper, requestId };
}
const sameLetter = (a, b) => a.author === b.author && a.message === b.message && a.paper === b.paper;

async function submitWish({ body, store, rateKey, limit, now = Date.now() }) {
  const data = validate(body);
  const { requestId, ...letter } = data;
  const id = "w_" + createHash("sha256").update(requestId).digest("hex").slice(0, 40);
  await store.consumeRate(rateKey, now, limit);
  const mode = await store.moderationMode();
  const wish = { id, ...letter, createdAt: now, status: mode === "manual" ? "pending" : "approved" };
  const saved = await store.createOnce(id, wish);
  if (!saved || !sameLetter(saved, letter)) throw new HttpError(409, "No pudimos confirmar esta carta.");
  // Only return the acknowledgement, not the stored name/message or other records.
  return { id, status: saved.status };
}

function createFirebaseStore(db) {
  const root = db.ref("esfera_deseos");
  return {
    async consumeRate(key, now, limit) {
      // One rolling minute bucket per hashed client IP. Persistent across Vercel instances.
      const ref = root.child("privateRate/" + key);
      const result = await ref.transaction(current => {
        const recent = current && Number.isFinite(current.begin) && current.begin <= now && now - current.begin < 60000;
        const count = recent && Number.isFinite(current.count) ? current.count : 0;
        if (count >= limit) return undefined;
        return { begin: recent ? current.begin : now, count: count + 1 };
      });
      if (!result.committed) throw new HttpError(429, "Hay muchos envíos. Intenta en un minuto.");
    },
    async moderationMode() {
      return (await root.child("settings/moderationMode").get()).val() || "manual";
    },
    async createOnce(id, wish) {
      const ref = root.child("wishes/" + id);
      const result = await ref.transaction(current => current === null ? wish : undefined);
      const stored = result.snapshot.val();
      if (result.committed) {
        // Fire a visual cue; a retry cannot create another letter.
        try { await root.child("commands/shake").set(wish.createdAt); } catch (_) { /* letter already committed */ }
      }
      return stored;
    }
  };
}

let db;
function firebaseDb() {
  if (db) return db;
  const { initializeApp, cert, getApps } = require("firebase-admin/app");
  const { getDatabase } = require("firebase-admin/database");
  const config = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "{}");
  if (config.project_id !== "vela-compartida-01a14bed" || !config.client_email || !config.private_key) {
    throw new Error("Firebase service credential missing or belongs to a different project");
  }
  const app = getApps().find(a => a.name === "esfera-server") || initializeApp({
    credential: cert(config),
    databaseURL: "https://vela-compartida-01a14bed-default-rtdb.firebaseio.com",
    // Limit this SDK to the explicit backend permission instead of bypassing rules.
    databaseAuthVariableOverride: { uid: "esfera-letter-service", token: { esferaRole: "ingest" } }
  }, "esfera-server");
  db = getDatabase(app);
  return db;
}

function checkRequest(req) {
  if (req.method !== "POST") throw new HttpError(405, "Solo POST.");
  if (!String(req.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "Se requiere JSON.");
  }
  if (req.headers["sec-fetch-site"] === "cross-site") throw new HttpError(403, "Origen no permitido.");
}

async function handle(req, { store, env = process.env, now = Date.now() } = {}) {
  checkRequest(req);
  const raw = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
  if (Buffer.byteLength(raw) > 4096) throw new HttpError(413, "Carta demasiado grande.");
  let body;
  try { body = JSON.parse(raw); } catch { throw new HttpError(400, "JSON inválido."); }
  validate(body);
  const secret = env.ESFERA_RATE_SECRET;
  if (typeof secret !== "string" || secret.length < 32) throw new HttpError(503, "El taller no está disponible.");
  const ip = String(req.headers["x-vercel-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const rateKey = createHmac("sha256", secret).update(ip).digest("hex");
  const requestedLimit = Number(env.ESFERA_RATE_LIMIT || 120);
  const limit = Number.isInteger(requestedLimit) && requestedLimit >= 20 && requestedLimit <= 500 ? requestedLimit : 120;
  return submitWish({ body, rateKey, limit, now, store: store || createFirebaseStore(firebaseDb()) });
}

module.exports = { handle, submitWish, validate, containsBlocked, createFirebaseStore, HttpError };
