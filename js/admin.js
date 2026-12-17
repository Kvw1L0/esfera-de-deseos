/**
 * ============================================================================
 * Esfera de Deseos — Panel de Administración (admin.html)
 * ============================================================================
 */
(function () {
  "use strict";

  const audioToggle = document.getElementById("audioEnabledToggle");
  const audioLabel = document.getElementById("audioLabel");
  const autoReadIAToggle = document.getElementById("autoReadIAToggle");
  const autoReadIALabel = document.getElementById("autoReadIALabel");
  const musicEnabledIAToggle = document.getElementById("musicEnabledIAToggle");
  const musicIALabel = document.getElementById("musicIALabel");
  const stagePausedIAToggle = document.getElementById("stagePausedIAToggle");
  const stagePausedIALabel = document.getElementById("stagePausedIALabel");
  const moderationToggle = document.getElementById("moderationModeToggle");
  const modeLabel = document.getElementById("modeLabel");
  const connectionBadge = document.getElementById("connectionBadge");
  const connectionLabel = document.getElementById("connectionLabel");

  const metricTotal = document.getElementById("metricTotal");
  const metricPending = document.getElementById("metricPending");
  const metricApproved = document.getElementById("metricApproved");
  const metricRejected = document.getElementById("metricRejected");

  const shakeStageBtn = document.getElementById("shakeStageBtn");
  const goldenDrawBtn = document.getElementById("goldenDrawBtn");
  const skipWishBtn = document.getElementById("skipWishBtn");
  const fireworksBtn = document.getElementById("fireworksBtn");
  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const resetAllBtn = document.getElementById("resetAllBtn");

  const customSpeakInput = document.getElementById("customSpeakInput");
  const customSpeakBtn = document.getElementById("customSpeakBtn");
  const musicVolumeSlider = document.getElementById("musicVolumeSlider");
  const musicVolumeValue = document.getElementById("musicVolumeValue");
  const voiceVolumeSlider = document.getElementById("voiceVolumeSlider");
  const voiceVolumeValue = document.getElementById("voiceVolumeValue");

  const adminQrUrl = document.getElementById("adminQrUrl");
  const adminQrImg = document.getElementById("adminQrImg");
  const copyQrUrlBtn = document.getElementById("copyQrUrlBtn");

  const filterTabs = document.getElementById("filterTabs");
  const wishesList = document.getElementById("wishesList");

  let currentFilter = "all";
  let allWishes = [];

  function initQR() {
    const joinUrl = window.location.href.replace(/admin\.html.*$/i, "index.html");
    if (adminQrUrl) adminQrUrl.textContent = joinUrl;
    if (adminQrImg) {
      adminQrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=4&data=${encodeURIComponent(joinUrl)}`;
    }
    copyQrUrlBtn?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(joinUrl);
        copyQrUrlBtn.textContent = "✓ Enlace Copiado";
        setTimeout(() => { copyQrUrlBtn.textContent = "📋 Copiar Enlace"; }, 2000);
      } catch {
        window.NDModal.alert(joinUrl, "Enlace para Participantes");
      }
    });
  }

  function escapeHtml(str) {
    return (str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderWishes() {
    const total = allWishes.length;
    const pending = allWishes.filter((w) => w.status === "pending").length;
    const approved = allWishes.filter((w) => w.status === "approved").length;
    const rejected = allWishes.filter((w) => w.status === "rejected").length;

    metricTotal.textContent = String(total);
    metricPending.textContent = String(pending);
    metricApproved.textContent = String(approved);
    metricRejected.textContent = String(rejected);

    const filtered = currentFilter === "all"
      ? allWishes
      : allWishes.filter((w) => w.status === currentFilter);

    if (filtered.length === 0) {
      wishesList.innerHTML = `<div class="wish-empty">No hay deseos en esta vista todavía.</div>`;
      return;
    }

    const sorted = [...filtered].reverse();
    wishesList.innerHTML = sorted.map((w) => {
      const statusText = w.status === "approved" ? "Aprobado" : w.status === "rejected" ? "Rechazado" : "Pendiente";
      return `
        <article class="wish-card is-${w.status}" data-id="${w.id}">
          <div class="wish-card-main">
            <div class="wish-card-header">
              <strong>${escapeHtml(w.author)}</strong>
              <span class="status-pill is-${w.status}">${statusText}</span>
            </div>
            <p class="wish-card-body">“${escapeHtml(w.message)}”</p>
          </div>
          <div class="wish-card-actions">
            ${w.status !== "approved" ? `<button class="btn btn-emerald btn-sm" data-action="approve">✓ Aprobar</button>` : ""}
            ${w.status !== "rejected" ? `<button class="btn btn-danger btn-sm" data-action="reject">✕ Rechazar</button>` : ""}
            ${w.status === "approved" ? `<button class="btn btn-gold btn-sm" data-action="highlight">❄ Destacar</button>` : ""}
            ${w.status === "approved" ? `<button class="btn btn-emerald btn-sm" data-action="readAloud">🎙 Voz IA</button>` : ""}
          </div>
        </article>
      `;
    }).join("");
  }

  wishesList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const card = btn.closest("[data-id]");
    if (!card) return;
    const id = card.getAttribute("data-id");
    const action = btn.getAttribute("data-action");
    if (action === "approve") window.EsferaDB.updateWishStatus(id, "approved");
    else if (action === "reject") window.EsferaDB.updateWishStatus(id, "rejected");
    else if (action === "highlight") window.EsferaDB.triggerHighlight(id);
    else if (action === "readAloud") window.EsferaDB.triggerReadAloud(id);
  });

  filterTabs.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-filter]");
    if (!tab) return;
    currentFilter = tab.getAttribute("data-filter");
    filterTabs.querySelectorAll(".filter-tab").forEach((t) => t.classList.toggle("is-active", t === tab));
    renderWishes();
  });

  audioToggle.addEventListener("change", () => {
    window.EsferaDB.updateSettings({ audioEnabled: audioToggle.checked });
  });

  autoReadIAToggle?.addEventListener("change", () => {
    window.EsferaDB.updateSettings({ autoReadIA: autoReadIAToggle.checked });
  });

  musicEnabledIAToggle?.addEventListener("change", () => {
    window.EsferaDB.updateSettings({ musicEnabledIA: musicEnabledIAToggle.checked });
  });

  stagePausedIAToggle?.addEventListener("change", () => {
    window.EsferaDB.updateSettings({ stagePausedIA: stagePausedIAToggle.checked });
  });

  moderationToggle.addEventListener("change", () => {
    window.EsferaDB.updateSettings({ moderationMode: moderationToggle.checked ? "manual" : "auto" });
  });

  shakeStageBtn.addEventListener("click", () => window.EsferaDB.triggerShake());
  fireworksBtn.addEventListener("click", () => window.EsferaDB.triggerFireworks());

  goldenDrawBtn?.addEventListener("click", () => {
    const approved = allWishes.filter((w) => w.status === "approved");
    if (approved.length === 0) {
      window.NDModal.alert("No hay deseos aprobados aún para realizar el sorteo.");
      return;
    }
    const pick = approved[Math.floor(Math.random() * approved.length)];
    window.EsferaDB.triggerGoldenDraw({
      id: pick.id,
      author: pick.author || "Un invitado especial",
      message: pick.message || ""
    });
  });

  skipWishBtn?.addEventListener("click", () => {
    window.EsferaDB.triggerSkipWish();
  });

  function sendCustomSpeak() {
    const text = (customSpeakInput?.value || "").trim();
    if (!text) return;
    window.EsferaDB.triggerCustomSpeak(text);
    customSpeakInput.value = "";
  }
  customSpeakBtn?.addEventListener("click", sendCustomSpeak);
  customSpeakInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendCustomSpeak();
    }
  });

  musicVolumeSlider?.addEventListener("input", () => {
    const val = Number(musicVolumeSlider.value);
    if (musicVolumeValue) musicVolumeValue.textContent = `${val}%`;
  });
  musicVolumeSlider?.addEventListener("change", () => {
    window.EsferaDB.updateSettings({ musicVolumeIA: Number(musicVolumeSlider.value) / 100 });
  });

  voiceVolumeSlider?.addEventListener("input", () => {
    const val = Number(voiceVolumeSlider.value);
    if (voiceVolumeValue) voiceVolumeValue.textContent = `${val}%`;
  });
  voiceVolumeSlider?.addEventListener("change", () => {
    window.EsferaDB.updateSettings({ voiceVolumeIA: Number(voiceVolumeSlider.value) / 100 });
  });

  exportCsvBtn.addEventListener("click", () => {
    if (allWishes.length === 0) {
      window.NDModal.alert("No hay deseos para exportar aún.");
      return;
    }
    const rows = [["ID", "Autor", "Deseo", "Estado", "Fecha"]];
    allWishes.forEach((w) => {
      rows.push([
        w.id,
        `"${(w.author || "").replace(/"/g, '""')}"`,
        `"${(w.message || "").replace(/"/g, '""')}"`,
        w.status,
        new Date(w.createdAt || Date.now()).toISOString()
      ]);
    });
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "esfera-de-deseos.csv";
    a.click();
  });

  resetAllBtn.addEventListener("click", async () => {
    const ok = await window.NDModal.confirm({
      title: "Reiniciar Esfera",
      message: "Se borrarán todos los deseos enviados hasta ahora.",
      icon: "🗑",
      variant: "danger",
      confirmClass: "btn-danger",
      confirmLabel: "Reiniciar"
    });
    if (ok) await window.EsferaDB.resetAll();
  });

  initQR();
  window.EsferaDB.init().then(({ isDemoMode }) => {
    connectionBadge.classList.add(isDemoMode ? "is-demo" : "is-live");
    connectionLabel.textContent = isDemoMode ? "Modo Demo Local" : "Firebase En Vivo";

    window.EsferaDB.subscribeSettings((settings) => {
      audioToggle.checked = Boolean(settings.audioEnabled);
      audioLabel.textContent = audioToggle.checked ? "On" : "Off";
      if (autoReadIAToggle) {
        autoReadIAToggle.checked = settings.autoReadIA !== false;
        autoReadIALabel.textContent = autoReadIAToggle.checked ? "On" : "Off";
      }
      if (musicEnabledIAToggle) {
        musicEnabledIAToggle.checked = settings.musicEnabledIA !== false;
        musicIALabel.textContent = musicEnabledIAToggle.checked ? "On" : "Off";
      }
      if (stagePausedIAToggle) {
        stagePausedIAToggle.checked = Boolean(settings.stagePausedIA);
        stagePausedIALabel.textContent = stagePausedIAToggle.checked ? "Sí" : "No";
      }
      if (typeof settings.musicVolumeIA === "number" && musicVolumeSlider) {
        const pct = Math.round(settings.musicVolumeIA * 100);
        musicVolumeSlider.value = String(pct);
        if (musicVolumeValue) musicVolumeValue.textContent = `${pct}%`;
      }
      if (typeof settings.voiceVolumeIA === "number" && voiceVolumeSlider) {
        const pct = Math.round(settings.voiceVolumeIA * 100);
        voiceVolumeSlider.value = String(pct);
        if (voiceVolumeValue) voiceVolumeValue.textContent = `${pct}%`;
      }
      const isManual = settings.moderationMode === "manual";
      moderationToggle.checked = isManual;
      modeLabel.textContent = isManual ? "Manual" : "Automático";
    });

    window.EsferaDB.subscribeWishes((wishes) => {
      allWishes = wishes;
      renderWishes();
    });
  });
})();
