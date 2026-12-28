const { handle, HttpError } = require("../lib/wish-service.cjs");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const receipt = await handle(req);
    return res.status(200).json(receipt);
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 503;
    if (status === 429) res.setHeader("Retry-After", "60");
    // Never log children's letters or credentials.
    return res.status(status).json({ error: error instanceof HttpError ? error.message : "El taller no está disponible. Intenta nuevamente." });
  }
};
