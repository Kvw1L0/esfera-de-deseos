// Run only from a trusted workstation with a service account allowed to manage Auth.
const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
(async () => {
  const [uid, role] = process.argv.slice(2);
  if (!uid || uid === "esfera-letter-service" || !["admin", "display"].includes(role)) throw Error("Uso: node scripts/set-role.cjs UID admin|display");
  const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "{}");
  if (account.project_id !== "vela-compartida-01a14bed") throw Error("Proyecto incorrecto");
  const auth = getAuth(initializeApp({ credential: cert(account) }));
  const user = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, { ...(user.customClaims || {}), esferaRole: role });
  console.log("Rol asignado. Cierra y vuelve a iniciar sesión para aplicarlo.");
})().catch(e => { console.error("No se asignó el rol:", e.code || e.message); process.exitCode = 1; });
