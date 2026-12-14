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
    if (e.target === authorInput || e.target === wishInput || e.target === anotherWishBtn) return;
    requestMotionIfNeeded();
    triggerGlobeShake(false);
  });

  // --------------------------------------------------------------------------
  // 4. Envío del Deseo
  // --------------------------------------------------------------------------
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
