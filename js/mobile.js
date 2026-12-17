/**
 * ============================================================================
 * Esfera de Deseos — Experiencia Móvil (index.html)
 * ============================================================================
 */
(function () {
  "use strict";

  const snowGlobeWrap = document.getElementById("snowGlobeWrap");
  const snowGlobeOrb = document.getElementById("snowGlobeOrb");
  const globeCanvas = document.getElementById("globeSnowCanvas");
  const bgCanvas = document.getElementById("mobileSnowCanvas");

  const wishFormView = document.getElementById("wishFormView");
  const wishSentView = document.getElementById("wishSentView");
  const authorInput = document.getElementById("authorInput");
  const wishInput = document.getElementById("wishInput");
  const charCounter = document.getElementById("charCounter");
  const shakeBtn = document.getElementById("shakeBtn");
  const sendWishBtn = document.getElementById("sendWishBtn");
  const anotherWishBtn = document.getElementById("anotherWishBtn");

  let swirlEnergy = 0.25; // 0..1.5
  let lastShakeTime = 0;
  let motionPermissionGranted = false;
  let audioCtx = null;

  // --------------------------------------------------------------------------
  // 1. Sonido cristalino suave al batir la esfera
  // --------------------------------------------------------------------------
  function playCrystalChime(intensity = 0.7) {
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});

      const notes = [1046.5, 1318.5, 1567.98, 2093.0];
      const now = audioCtx.currentTime;
      notes.forEach((f, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f + Math.random() * 18, now + idx * 0.045);
        gain.gain.setValueAtTime(0.001, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.05 * intensity, now + idx * 0.045 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.35);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.38);
      });
    } catch {
      // Ignorar si el navegador bloquea audio
    }
  }

  // --------------------------------------------------------------------------
  // 2. Física de Nieve en Remolino dentro de la Esfera
  // --------------------------------------------------------------------------
  function initGlobeSnow() {
    if (!globeCanvas) return;
    const ctx = globeCanvas.getContext("2d");
    let size = 300;
    const flakes = [];
    const FLAKE_COUNT = 135;

    function resize() {
      const rect = snowGlobeOrb.getBoundingClientRect();
      size = Math.max(220, Math.round(rect.width));
      globeCanvas.width = size;
      globeCanvas.height = size;
    }
    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < FLAKE_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * 0.46;
      flakes.push({
        x: 0.5 + Math.cos(angle) * dist,
        y: 0.5 + Math.sin(angle) * dist,
        vx: (Math.random() - 0.5) * 0.004,
        vy: 0.0015 + Math.random() * 0.003,
        r: 1.2 + Math.random() * 2.6,
        alpha: 0.4 + Math.random() * 0.58
      });
    }

    function loop() {
      ctx.clearRect(0, 0, size, size);
      swirlEnergy = Math.max(0.02, swirlEnergy * 0.985);

      const cx = 0.5;
      const cy = 0.5;

      for (const f of flakes) {
        const dx = f.x - cx;
        const dy = f.y - cy;
        const dist = Math.hypot(dx, dy) || 0.001;

        if (swirlEnergy > 0.12) {
          // Fuerza de remolino tangencial + turbulencia ascendente al batir
          const tangentX = -dy / dist;
          const tangentY = dx / dist;
          f.vx += tangentX * swirlEnergy * 0.0032 + (Math.random() - 0.5) * swirlEnergy * 0.0022;
          f.vy += tangentY * swirlEnergy * 0.0032 - swirlEnergy * 0.0014;
        }

        // Gravedad suave para que la nieve caiga al asentarse
        f.vy += 0.00018;
        f.vx *= 0.975;
        f.vy *= 0.975;

        f.x += f.vx;
        f.y += f.vy;

        // Mantener dentro del círculo de cristal
        const ndx = f.x - cx;
        const ndy = f.y - cy;
        const nDist = Math.hypot(ndx, ndy);
        if (nDist > 0.47) {
          const nx = ndx / nDist;
          const ny = ndy / nDist;
          f.x = cx + nx * 0.47;
          f.y = cy + ny * 0.47;
          if (ny > 0.55 && swirlEnergy < 0.12) {
            f.y = 0.06 + Math.random() * 0.1;
            f.x = 0.25 + Math.random() * 0.5;
            f.vy = 0.001;
          } else {
            f.vx *= -0.5;
            f.vy *= -0.5;
          }
        }

        const px = f.x * size;
        const py = f.y * size;
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, f.alpha + swirlEnergy * 0.25)})`;
        ctx.beginPath();
        ctx.arc(px, py, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  function initBgSnow() {
    if (!bgCanvas) return;
    const ctx = bgCanvas.getContext("2d");
    let w = 0;
    let h = 0;
    const flakes = [];

    function resize() {
      w = bgCanvas.width = window.innerWidth;
      h = bgCanvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < 40; i++) {
      flakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 2,
        vy: 0.35 + Math.random() * 0.75,
        vx: (Math.random() - 0.5) * 0.3,
        alpha: 0.18 + Math.random() * 0.4
      });
    }

    function loop() {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.x += f.vx;
        f.y += f.vy;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  // --------------------------------------------------------------------------
  // 3. Detección de Agitado (Acelerómetro + Botón)
  // --------------------------------------------------------------------------
  function triggerGlobeShake(syncRemote = true) {
    const now = Date.now();
    swirlEnergy = 1.45;
    snowGlobeWrap.classList.remove("is-shaking");
    void snowGlobeWrap.offsetWidth;
    snowGlobeWrap.classList.add("is-shaking");

    if (navigator.vibrate) navigator.vibrate([18, 24, 18]);
    playCrystalChime(0.8);

    if (syncRemote && now - lastShakeTime > 1200) {
      lastShakeTime = now;
      window.EsferaDB.triggerShake().catch(() => {});
    }
  }

  function attachMotionListener() {
    let lastAcc = { x: 0, y: 0, z: 0 };
    let lastCheck = 0;

    window.addEventListener("devicemotion", (e) => {
      const acc = e.accelerationIncludingGravity || e.acceleration;
      if (!acc) return;
      const now = Date.now();
      if (now - lastCheck < 90) return;
      lastCheck = now;

      const delta =
        Math.abs((acc.x || 0) - lastAcc.x) +
        Math.abs((acc.y || 0) - lastAcc.y) +
        Math.abs((acc.z || 0) - lastAcc.z);

      lastAcc = { x: acc.x || 0, y: acc.y || 0, z: acc.z || 0 };

      if (delta > 20) {
        triggerGlobeShake(true);
      }
    });
  }

  async function requestMotionIfNeeded() {
    if (motionPermissionGranted) return;
    motionPermissionGranted = true;
    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      try {
        const res = await DeviceMotionEvent.requestPermission();
        if (res === "granted") attachMotionListener();
      } catch {
        // Usuario rechazó o no soportado
      }
    } else if ("DeviceMotionEvent" in window) {
      attachMotionListener();
    }
  }

  shakeBtn.addEventListener("click", () => {
    requestMotionIfNeeded();
    triggerGlobeShake(true);
  });

  snowGlobeOrb.addEventListener("click", (e) => {
    if (e.target === authorInput || e.target === wishInput || e.target === anotherWishBtn || e.target.id === "downloadCardBtn") return;
    requestMotionIfNeeded();
    triggerGlobeShake(false);
  });

  // --------------------------------------------------------------------------
  // 4. Envío del Deseo & Recuerdo Descargable con Santa y la Esfera
  // --------------------------------------------------------------------------
  let lastSentWish = { author: "Amigo", message: "Feliz Navidad" };
  const downloadCardBtn = document.getElementById("downloadCardBtn");

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(" ");
    let line = "";
    let curY = y;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + " ";
      if (ctx.measureText(testLine).width > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, curY);
        line = words[n] + " ";
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line.trim()) ctx.fillText(line.trim(), x, curY);
    return curY;
  }

  async function downloadSantaPostcard(author, message) {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1350;
    const ctx = c.getContext("2d");

    // Fondo nocturno invernal
    const bg = ctx.createLinearGradient(0, 0, 0, 1350);
    bg.addColorStop(0, "#050c1a");
    bg.addColorStop(0.55, "#0b1e36");
    bg.addColorStop(1, "#091c18");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Estrellas y nieve de fondo
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.25 + Math.random() * 0.65})`;
      ctx.beginPath();
      ctx.arc(Math.random() * 1080, Math.random() * 1350, 1.5 + Math.random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Doble marco dorado
    ctx.strokeStyle = "rgba(255, 209, 102, 0.85)";
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, 1008, 1278);
    ctx.strokeStyle = "rgba(255, 209, 102, 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(54, 54, 972, 1242);

    // Título superior
    ctx.fillStyle = "#FFD166";
    ctx.font = "700 32px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("✦  ESFERA DE DESEOS  ✦", 540, 118);

    // Santa Claus detrás de la esfera sosteniéndola
    const sx = 540;
    const sy = 360;

    // Traje rojo
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.ellipse(sx, sy + 185, 195, 145, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Rostro, barba y gorro de Santa
    ctx.fillStyle = "#f6c9a5";
    ctx.beginPath();
    ctx.arc(sx, sy, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(sx, sy + 32, 86, 0, Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx - 44, sy + 44, 34, 0, Math.PI * 2);
    ctx.arc(sx + 44, sy + 44, 34, 0, Math.PI * 2);
    ctx.fill();

    // Ojos y nariz
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(sx - 28, sy - 14, 7, 0, Math.PI * 2);
    ctx.arc(sx + 28, sy - 14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e8997a";
    ctx.beginPath();
    ctx.arc(sx, sy + 8, 12, 0, Math.PI * 2);
    ctx.fill();

    // Gorro
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(sx - 84, sy - 50);
    ctx.quadraticCurveTo(sx - 12, sy - 175, sx + 105, sy - 102);
    ctx.lineTo(sx + 84, sy - 50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(sx - 92, sy - 64, 184, 28, 14);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + 108, sy - 98, 18, 0, Math.PI * 2);
    ctx.fill();

    // Esfera de Cristal sostenida por Santa
    const gx = 540;
    const gy = 655;
    const gr = 205;

    const halo = ctx.createRadialGradient(gx, gy, gr * 0.7, gx, gy, gr * 1.45);
    halo.addColorStop(0, "rgba(186, 230, 253, 0.35)");
    halo.addColorStop(1, "rgba(186, 230, 253, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(gx, gy, gr * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.clip();

    const orbBg = ctx.createRadialGradient(gx - 40, gy - 50, 12, gx, gy, gr);
    orbBg.addColorStop(0, "#143558");
    orbBg.addColorStop(1, "#061120");
    ctx.fillStyle = orbBg;
    ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);

    // Colina y pino dentro de la esfera
    ctx.fillStyle = "#dceefb";
    ctx.beginPath();
    ctx.ellipse(gx, gy + gr * 0.82, gr * 1.05, gr * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#15803d";
    ctx.beginPath();
    ctx.moveTo(gx, gy - 95);
    ctx.lineTo(gx + 85, gy + 115);
    ctx.lineTo(gx - 85, gy + 115);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#FFD166";
    ctx.beginPath();
    ctx.arc(gx, gy - 102, 10, 0, Math.PI * 2);
    ctx.fill();

    // Nieve dentro de la esfera
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(gx + (Math.random() - 0.5) * gr * 1.8, gy + (Math.random() - 0.5) * gr * 1.8, 2 + Math.random() * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = "rgba(186, 230, 253, 0.78)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.stroke();

    // Manos blancas de Santa abrazando los lados de la esfera
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(gx - gr + 10, gy + 28, 36, 0, Math.PI * 2);
    ctx.arc(gx + gr - 10, gy + 28, 36, 0, Math.PI * 2);
    ctx.fill();

    // Carta / Pergamino del deseo abajo
    ctx.fillStyle = "rgba(10, 22, 38, 0.82)";
    ctx.strokeStyle = "rgba(255, 209, 102, 0.6)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(100, 900, 880, 310, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "italic 38px Georgia, serif";
    const lastY = wrapCanvasText(ctx, `“${message}”`, 540, 975, 780, 52);

    ctx.fillStyle = "#FFD166";
    ctx.font = "700 32px Georgia, serif";
    ctx.fillText(`— ${author}`, 540, Math.min(1170, lastY + 70));

    try {
      const logo = new Image();
      logo.crossOrigin = "anonymous";
      await new Promise((res, rej) => {
        logo.onload = res;
        logo.onerror = rej;
        logo.src = "assets/logo-methanex.png";
      });
      const pillW = 280;
      const pillH = 74;
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.beginPath();
      ctx.roundRect(540 - pillW * 0.5, 1228, pillW, pillH, 37);
      ctx.fill();
      const lH = 48;
      const lW = lH * (logo.naturalWidth / Math.max(1, logo.naturalHeight));
      ctx.drawImage(logo, 540 - lW * 0.5, 1228 + (pillH - lH) * 0.5, lW, lH);
    } catch {
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      ctx.font = "600 22px Georgia, serif";
      ctx.fillText("FELIZ NAVIDAD · METHANEX", 540, 1272);
    }

    const link = document.createElement("a");
    link.download = "mi-deseo-con-santa.png";
    link.href = c.toDataURL("image/png");
    link.click();
  }

  downloadCardBtn?.addEventListener("click", () => {
    downloadSantaPostcard(lastSentWish.author, lastSentWish.message);
  });

  wishInput.addEventListener("input", () => {
    charCounter.textContent = `${wishInput.value.length}/140`;
  });

  sendWishBtn.addEventListener("click", async () => {
    requestMotionIfNeeded();
    const author = authorInput.value.trim() || "Anónimo";
    const message = wishInput.value.trim();

    if (!message) {
      await window.NDModal.alert("Escribe tu deseo dentro de la esfera antes de enviarlo.", "Falta tu deseo", "❄");
      wishInput.focus();
      return;
    }

    sendWishBtn.disabled = true;
    sendWishBtn.textContent = "Enviando...";

    try {
      const wish = await window.EsferaDB.submitWish({ author, message });
      triggerGlobeShake(false);

      if (wish.status === "rejected") {
        await window.NDModal.alert("Tu mensaje contiene palabras no permitidas. Intenta con otro deseo.", "Mensaje bloqueado", "⚠");
      } else {
        lastSentWish = { author, message };
        wishFormView.classList.add("is-hidden");
        wishSentView.classList.remove("is-hidden");
        sendWishBtn.classList.add("is-hidden");
      }
    } catch {
      await window.NDModal.alert("No se pudo enviar tu deseo. Revisa tu conexión.", "Error", "⚠");
    } finally {
      sendWishBtn.disabled = false;
      sendWishBtn.textContent = "✨ Enviar Deseo";
    }
  });

  anotherWishBtn.addEventListener("click", () => {
    wishInput.value = "";
    charCounter.textContent = "0/140";
    wishSentView.classList.add("is-hidden");
    wishFormView.classList.remove("is-hidden");
    sendWishBtn.classList.remove("is-hidden");
  });

  initBgSnow();
  initGlobeSnow();
  window.EsferaDB.init();
})();
