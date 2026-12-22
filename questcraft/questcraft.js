(function () {
  "use strict";

  const statusEl = document.getElementById("copy-status");

  async function copyText(text, btn) {
    if (!text) return;
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (_e) {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.className = "sr-only";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch (_e) {
        ok = false;
      }
    }

    if (ok && btn) {
      const label = btn.querySelector("[data-copy-label]");
      const orig = label ? label.textContent : btn.textContent;
      if (label) label.textContent = "Copied!";
      else btn.textContent = "Copied!";
      btn.classList.add("is-copied");
      if (statusEl) statusEl.textContent = "Copied to clipboard.";
      window.setTimeout(() => {
        if (label) label.textContent = orig;
        else btn.textContent = orig;
        btn.classList.remove("is-copied");
      }, 1800);
    }
  }

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      copyText(btn.getAttribute("data-copy") || "", btn);
    });
  });

  // Sunset <-> Night Aurora drag slider (CSP-safe via adoptedStyleSheets)
  const stage = document.getElementById("compare-stage");
  const range = document.getElementById("compare-range");
  if (stage && range) {
    let compareSheet = null;
    try {
      if ("adoptedStyleSheets" in document && typeof CSSStyleSheet === "function") {
        compareSheet = new CSSStyleSheet();
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, compareSheet];
      }
    } catch (_e) {
      compareSheet = null;
    }

    function applySplit(pct) {
      const clamped = Math.max(0, Math.min(100, Number(pct)));
      const rounded = Math.round(clamped * 10) / 10;
      range.value = String(Math.round(rounded));
      if (compareSheet) {
        compareSheet.replaceSync(
          ".compare-overlay{clip-path:inset(0 0 0 " + rounded + "%);}" +
          ".compare-divider{left:" + rounded + "%;}"
        );
      }
    }

    applySplit(50);

    range.addEventListener("input", () => {
      applySplit(range.value);
    });

    let dragging = false;
    function updateFromClientX(clientX) {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      applySplit(pct);
    }

    stage.addEventListener("pointerdown", (e) => {
      if (e.target === range) return;
      dragging = true;
      stage.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });

    stage.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });

    function stopDrag() {
      dragging = false;
    }
    stage.addEventListener("pointerup", stopDrag);
    stage.addEventListener("lostpointercapture", stopDrag);
  }

  // Bento Gallery "Show all 12" toggle
  const toggleBtn = document.getElementById("gallery-toggle");
  const extraShots = Array.from(document.querySelectorAll("[data-extra]"));
  if (toggleBtn && extraShots.length > 0) {
    let expanded = false;
    toggleBtn.addEventListener("click", () => {
      expanded = !expanded;
      extraShots.forEach((el) => {
        el.hidden = !expanded;
      });
      toggleBtn.setAttribute("aria-expanded", expanded ? "true" : "false");
      const span = toggleBtn.querySelector("span");
      if (span) span.textContent = expanded ? "Show top 6 previews" : "Show all 12 previews";
    });
  }

  // Lightbox (browses all 12 stills even when bento shows top 6)
  const dialog = document.getElementById("lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbTitle = document.getElementById("lb-title");
  const lbCaption = document.getElementById("lb-caption");
  const lbCount = document.getElementById("lb-count");
  const triggers = Array.from(document.querySelectorAll("[data-shot]"));

  if (!dialog || !lbImg || triggers.length === 0) return;

  let current = 0;

  function render(index) {
    current = (index + triggers.length) % triggers.length;
    const btn = triggers[current];
    lbImg.src = btn.getAttribute("data-src") || "";
    lbImg.alt = btn.getAttribute("data-title") || "";
    if (lbTitle) lbTitle.textContent = btn.getAttribute("data-title") || "";
    if (lbCaption) lbCaption.textContent = btn.getAttribute("data-caption") || "";
    if (lbCount) lbCount.textContent = (current + 1) + " / " + triggers.length;
  }

  triggers.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      render(idx);
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    });
  });

  dialog.querySelector("[data-lb='close']")?.addEventListener("click", () => dialog.close());
  dialog.querySelector("[data-lb='prev']")?.addEventListener("click", () => render(current - 1));
  dialog.querySelector("[data-lb='next']")?.addEventListener("click", () => render(current + 1));

  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  window.addEventListener("keydown", (e) => {
    if (!dialog.open) return;
    if (e.key === "ArrowLeft") render(current - 1);
    else if (e.key === "ArrowRight") render(current + 1);
  });
})();
