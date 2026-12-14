/**
 * ============================================================================
 * Esfera de Deseos — Escenario 60FPS Esfera de Cristal (pantalla.html)
 * ============================================================================
 */
(function () {
  "use strict";

  const canvas = document.getElementById("stageCanvas");
  const ctx = canvas.getContext("2d");

  const wishShowcase = document.getElementById("wishShowcase");
  const wishShowcaseText = document.getElementById("wishShowcaseText");
  const wishShowcaseAuthor = document.getElementById("wishShowcaseAuthor");
  const stageQrOverlay = document.getElementById("stageQrOverlay");
  const stageQrImg = document.getElementById("stageQrImg");
  const stageQrUrl = document.getElementById("stageQrUrl");

  // --------------------------------------------------------------------------
  // 1. Audio Cristalino (Web Audio API)
  // --------------------------------------------------------------------------
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = false;
    }
    ensureContext() {
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) this.ctx = new Ctx();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    }
    setEnabled(val) {
      this.enabled = Boolean(val);
      if (this.enabled) this.ensureContext();
    }
    playChime() {
      if (!this.enabled) return;
      this.ensureContext();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [880, 1174.66, 1567.98].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + idx * 0.06);
        gain.gain.setValueAtTime(0.001, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.06 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.55);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.6);
      });
    }
  }

  const sound = new SoundEngine();

  // --------------------------------------------------------------------------
  // 2. Geometría de la Esfera Gigante & Partículas
  // --------------------------------------------------------------------------
  let width = 0;
  let height = 0;
  let swirlEnergy = 0.25;
  let globeShakeOffset = 0;

  const bgStars = [];
  const outerSnow = [];
  const globeFlakes = [];
  const fireworks = [];

  function buildScene() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;

    bgStars.length = 0;
    for (let i = 0; i < 110; i++) {
      bgStars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.6 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025
      });
    }

    outerSnow.length = 0;
    for (let i = 0; i < 65; i++) {
      outerSnow.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + Math.random() * 2,
        vy: 0.4 + Math.random() * 0.8,
        vx: (Math.random() - 0.5) * 0.35,
        alpha: 0.14 + Math.random() * 0.35
      });
    }

    globeFlakes.length = 0;
    for (let i = 0; i < 240; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * 0.94;
      globeFlakes.push({
        nx: Math.cos(a) * d,
        ny: Math.sin(a) * d,
        vx: (Math.random() - 0.5) * 0.004,
        vy: 0.002 + Math.random() * 0.004,
        r: 1.4 + Math.random() * 2.8,
        alpha: 0.45 + Math.random() * 0.55
      });
    }
  }

  window.addEventListener("resize", buildScene);
  buildScene();

  function spawnFirework(x, y) {
    const palette = ["186, 230, 253", "255, 209, 102", "230, 57, 70", "74, 222, 128"];
    const rgb = palette[Math.floor(Math.random() * palette.length)];
    for (let i = 0; i < 42; i++) {
      const a = (Math.PI * 2 * i) / 42;
      const spd = 2 + Math.random() * 5;
      fireworks.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        decay: 0.015 + Math.random() * 0.015,
        r: 2 + Math.random() * 2,
        rgb
      });
    }
  }

  function triggerSwirl() {
    swirlEnergy = 1.5;
    globeShakeOffset = 1.0;
    sound.playChime();
  }

  // --------------------------------------------------------------------------
  // 3. Renderizado 60FPS
  // --------------------------------------------------------------------------
  function renderFrame(now) {
    ctx.clearRect(0, 0, width, height);

    // Fondo nocturno invernal sobrio
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#040914");
    sky.addColorStop(0.55, "#081726");
    sky.addColorStop(1, "#071a18");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    for (const st of bgStars) {
      st.phase += st.speed;
      const a = 0.2 + 0.5 * (0.5 + 0.5 * Math.sin(st.phase));
      ctx.fillStyle = `rgba(240, 248, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const f of outerSnow) {
      f.x += f.vx;
      f.y += f.vy;
      if (f.y > height + 5) { f.y = -5; f.x = Math.random() * width; }
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fuegos artificiales exteriores
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const fw = fireworks[i];
      fw.x += fw.vx;
      fw.y += fw.vy;
      fw.vy += 0.04;
      fw.life -= fw.decay;
      if (fw.life <= 0) { fireworks.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(${fw.rgb}, ${fw.life})`;
      ctx.beginPath();
      ctx.arc(fw.x, fw.y, fw.r * fw.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Esfera de Cristal Gigante
    swirlEnergy = Math.max(0.04, swirlEnergy * 0.988);
    globeShakeOffset = Math.max(0, globeShakeOffset * 0.9);

    const shakeX = globeShakeOffset > 0.02 ? Math.sin(now * 0.06) * 10 * globeShakeOffset : 0;
    const shakeY = globeShakeOffset > 0.02 ? Math.cos(now * 0.05) * 6 * globeShakeOffset : 0;

    const radius = Math.min(width * 0.34, height * 0.37);
    const gx = width * 0.5 + shakeX;
    const gy = height * 0.44 + shakeY;

    // Halo exterior cristalino
    const outerHalo = ctx.createRadialGradient(gx, gy, radius * 0.85, gx, gy, radius * 1.35);
    outerHalo.addColorStop(0, `rgba(125, 211, 252, ${0.18 + swirlEnergy * 0.14})`);
    outerHalo.addColorStop(1, "rgba(125, 211, 252, 0)");
    ctx.fillStyle = outerHalo;
    ctx.beginPath();
    ctx.arc(gx, gy, radius * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Contenido recortado dentro de la esfera
    ctx.save();
    ctx.beginPath();
    ctx.arc(gx, gy, radius, 0, Math.PI * 2);
    ctx.clip();

    const innerSky = ctx.createRadialGradient(gx - radius * 0.2, gy - radius * 0.3, 10, gx, gy, radius);
    innerSky.addColorStop(0, "#102a46");
    innerSky.addColorStop(0.7, "#09182b");
    innerSky.addColorStop(1, "#040b16");
    ctx.fillStyle = innerSky;
    ctx.fillRect(gx - radius, gy - radius, radius * 2, radius * 2);

    // Colina nevada inferior dentro de la esfera
    ctx.fillStyle = "#dceefb";
    ctx.beginPath();
    ctx.ellipse(gx, gy + radius * 0.82, radius * 1.05, radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pino navideño acogedor dentro de la esfera
    const treeTop = gy - radius * 0.36;
    const treeBot = gy + radius * 0.58;
    const treeW = radius * 0.42;
    for (let l = 0; l < 4; l++) {
      const t0 = l / 4;
      const t1 = (l + 1.2) / 4;
      const yT = treeTop + t0 * (treeBot - treeTop) * 0.82;
      const yB = treeTop + Math.min(1, t1) * (treeBot - treeTop);
      const hw = Math.min(1, t1) * treeW;
      ctx.fillStyle = l % 2 === 0 ? "#14532d" : "#166534";
      ctx.beginPath();
      ctx.moveTo(gx, yT);
      ctx.lineTo(gx + hw, yB);
      ctx.lineTo(gx - hw, yB);
      ctx.closePath();
      ctx.fill();
    }
    // Estrella del pino interior
    ctx.fillStyle = "#FFD166";
    ctx.beginPath();
    ctx.arc(gx, treeTop - 4, 7, 0, Math.PI * 2);
    ctx.fill();

    // Nieve en remolino dentro de la esfera
    for (const fl of globeFlakes) {
      const dist = Math.hypot(fl.nx, fl.ny) || 0.001;
      if (swirlEnergy > 0.14) {
        const tx = -fl.ny / dist;
        const ty = fl.nx / dist;
        fl.vx += tx * swirlEnergy * 0.0065 + (Math.random() - 0.5) * swirlEnergy * 0.004;
        fl.vy += ty * swirlEnergy * 0.0065 - swirlEnergy * 0.0025;
      }
      fl.vy += 0.00032;
      fl.vx *= 0.975;
      fl.vy *= 0.975;
      fl.nx += fl.vx;
      fl.ny += fl.vy;

      const nd = Math.hypot(fl.nx, fl.ny);
      if (nd > 0.96) {
        fl.nx = (fl.nx / nd) * 0.96;
        fl.ny = (fl.ny / nd) * 0.96;
        if (fl.ny > 0.6 && swirlEnergy < 0.14) {
          fl.ny = -0.85 + Math.random() * 0.15;
          fl.nx = (Math.random() - 0.5) * 0.9;
          fl.vy = 0.002;
        } else {
          fl.vx *= -0.5;
          fl.vy *= -0.5;
        }
      }

      const fx = gx + fl.nx * radius;
      const fy = gy + fl.ny * radius;
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, fl.alpha + swirlEnergy * 0.25)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, fl.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reflejo curvo de cristal
    ctx.save();
    ctx.translate(gx - radius * 0.36, gy - radius * 0.38);
    ctx.rotate(-0.55);
    const glare = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 0.45);
    glare.addColorStop(0, "rgba(255, 255, 255, 0.34)");
    glare.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = glare;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.42, radius * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore(); // Fin clip esfera

    // Borde brillante del cristal
    ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(gx, gy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Pedestal de madera y oro debajo de la esfera
    const pedW = radius * 1.18;
    const pedH = radius * 0.26;
    const pedX = gx - pedW * 0.5;
    const pedY = gy + radius * 0.86;

    const pedGrad = ctx.createLinearGradient(pedX, pedY, pedX, pedY + pedH);
    pedGrad.addColorStop(0, "#6b3e1b");
    pedGrad.addColorStop(0.5, "#3e210b");
    pedGrad.addColorStop(1, "#1e0e04");
    ctx.fillStyle = pedGrad;

    ctx.beginPath();
    ctx.roundRect(pedX, pedY, pedW, pedH, [12, 12, 28, 28]);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 209, 102, 0.72)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#FFD166";
    ctx.font = `700 ${Math.max(14, Math.round(radius * 0.075))}px Cinzel, Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦ ESFERA DE DESEOS ✦", gx, pedY + pedH * 0.52);

    requestAnimationFrame(renderFrame);
  }

  // --------------------------------------------------------------------------
  // 4. Rotación de Deseos Aprobados dentro de la Esfera
  // --------------------------------------------------------------------------
  let approvedWishes = [];
  let wishIndex = 0;
  let knownWishIds = new Set();
  let cycleTimer = null;

  function showWish(wish) {
    if (!wish) {
      wishShowcase.classList.add("is-hidden");
      return;
    }
    wishShowcaseText.textContent = `“${wish.message}”`;
    wishShowcaseAuthor.textContent = `— ${wish.author}`;
    wishShowcase.classList.remove("is-hidden");
  }

  function startWishCycle() {
    if (cycleTimer) clearInterval(cycleTimer);
    if (approvedWishes.length === 0) {
      showWish(null);
      return;
    }
    showWish(approvedWishes[wishIndex % approvedWishes.length]);
    cycleTimer = setInterval(() => {
      if (approvedWishes.length === 0) return;
      wishIndex = (wishIndex + 1) % approvedWishes.length;
      showWish(approvedWishes[wishIndex]);
    }, 6500);
  }

  function setupQrShortcut() {
    const joinUrl = window.location.href.replace(/pantalla\.html.*$/i, "index.html");
    if (stageQrUrl) stageQrUrl.textContent = joinUrl;
    if (stageQrImg) {
      stageQrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=6&data=${encodeURIComponent(joinUrl)}`;
    }
    window.addEventListener("keydown", (e) => {
      if (e.key === "q" || e.key === "Q") {
        stageQrOverlay?.classList.toggle("is-hidden");
      }
    });
  }

  setupQrShortcut();
  requestAnimationFrame(renderFrame);

  window.EsferaDB.init().then(() => {
    window.EsferaDB.subscribeSettings((settings) => {
      sound.setEnabled(Boolean(settings.audioEnabled));
    });

    window.EsferaDB.subscribeWishes((wishes) => {
      const nextApproved = wishes.filter((w) => w.status === "approved");
      const newlyAdded = nextApproved.find((w) => !knownWishIds.has(w.id));
      knownWishIds = new Set(nextApproved.map((w) => w.id));
      approvedWishes = nextApproved;

      if (newlyAdded) {
        wishIndex = nextApproved.indexOf(newlyAdded);
        triggerSwirl();
        showWish(newlyAdded);
      }
      startWishCycle();
    });

    window.EsferaDB.subscribeCommands((cmd) => {
      if (cmd.type === "shake") {
        triggerSwirl();
      } else if (cmd.type === "highlight" && cmd.wishId) {
        const found = approvedWishes.find((w) => w.id === cmd.wishId);
        if (found) {
          triggerSwirl();
          showWish(found);
        }
      } else if (cmd.type === "fireworks") {
        for (let i = 0; i < 6; i++) {
          setTimeout(() => {
            spawnFirework(width * (0.15 + Math.random() * 0.7), height * (0.15 + Math.random() * 0.35));
          }, i * 160);
        }
      } else if (cmd.type === "reset") {
        approvedWishes = [];
        knownWishIds.clear();
        showWish(null);
      }
    });
  });
})();
