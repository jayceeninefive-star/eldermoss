(() => {
  const statusEl = document.getElementById("copy-status");

  async function copyText(text, btn) {
    let ok = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (_) {}
    }
    if (!ok) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand("copy"); } catch (_) {}
      ta.remove();
    }
    if (ok && btn) {
      const labelEl = btn.querySelector("[data-copy-label]");
      const orig = labelEl ? labelEl.textContent : btn.textContent;
      if (labelEl) labelEl.textContent = "Copied!";
      else btn.textContent = "Copied!";
      if (statusEl) statusEl.textContent = "Copied to clipboard";
      setTimeout(() => {
        if (labelEl) labelEl.textContent = orig;
        else btn.textContent = orig;
      }, 1800);
    }
  }

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      copyText(btn.getAttribute("data-copy") || "", btn);
    });
  });

  // Lightbox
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
