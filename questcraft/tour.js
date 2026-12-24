(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const stillEl = $("still");
  const noticeEl = $("notice");

  function showUnavailable() {
    if (stillEl) stillEl.hidden = false;
    if (noticeEl) noticeEl.textContent = "3D view unavailable on this device";
  }

  let canvas, g, prog, mesh, h, loc;

  try {
    canvas = $("c");
    if (!canvas || !window.TOUR_DATA) {
      throw new Error("missing");
    }
    g = canvas.getContext("webgl2", {
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true
    });
    if (!g) {
      throw new Error("no-webgl2");
    }

    mesh = Uint8Array.from(atob(window.TOUR_DATA.meshBase64), (s) => s.charCodeAt(0));
    h = new Uint32Array(mesh.buffer, 0, 3);

    prog = g.createProgram();
    if (!prog) throw new Error("no-program");

    function attach(type, source) {
      const sh = g.createShader(type);
      if (!sh) throw new Error("no-shader");
      g.shaderSource(sh, source);
      g.compileShader(sh);
      if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) {
        throw new Error("compile");
      }
      g.attachShader(prog, sh);
    }

    attach(g.VERTEX_SHADER, window.TOUR_DATA.vertexShader);
    attach(g.FRAGMENT_SHADER, window.TOUR_DATA.fragmentShader);
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) {
      throw new Error("link");
    }
    g.useProgram(prog);

    function buf(type, data) {
      g.bindBuffer(type, g.createBuffer());
      g.bufferData(type, data, g.STATIC_DRAW);
    }
    buf(g.ARRAY_BUFFER, mesh.subarray(12, 12 + 20 * h[1]));
    buf(g.ELEMENT_ARRAY_BUFFER, mesh.subarray(12 + 20 * h[1]));
    for (let i = 0; i < 3; i++) {
      g.vertexAttribPointer(i, i ? 4 : 3, i ? g.UNSIGNED_BYTE : g.FLOAT, !!i, 20, i ? 8 + 4 * i : 0);
      g.enableVertexAttribArray(i);
    }

    const tex = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, tex);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);

    loc = (name) => g.getUniformLocation(prog, name);
    g.enable(g.DEPTH_TEST);
    g.depthFunc(g.LEQUAL);
  } catch (_err) {
    showUnavailable();
    return;
  }

  // All 9 Lake House stops (preserved indices for compatibility)
  const stops = [
    ["Lounge",      0,      1.56,  -1.69,   0,   false, 0,  0.00],
    ["Hearth",     -0.82,   1.56,   1.17, -59,   false, 0,  0.04],
    ["Library",    -1.19,   1.56,  -2.79, -53,   false, 0,  0.02],
    ["Balcony",     4.112,  4.278,  3.821,-106,  false, 0,  0.37],
    ["Dock",        0,      1.56,   6.97,   0,   false, 0, -0.06],
    ["Sofa",       -2.68,   1.39,  -0.38,  24,   true,  0,  0.02],
    ["Desk",       -2.78,   1.24,  -3.82,-171,   true,  2,  0.09],
    ["Coffee bar",  2.7,    1.464,  2.57,  47,   true,  1,  0.02],
    ["Lake",        2.88,   1.34,   6.071,-22,   true,  4, -0.03]
  ];

  // Auto-tour scenic sequence
  const autoSequence = [0, 1, 3, 4, 8, 2];

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let which = 0;
  let yaw = 0;
  let pitch = 0;
  let drag = null;

  // Mood state: nightBlend 0 = Sunset, 1 = Night Aurora; hourOverride null = use nightBlend (localHour = -1)
  let nightBlend = 0;
  let nightTarget = 0;
  let hourOverride = null;

  // Startup purple load-in descent (4.8 s load-in, 4.2 s launch-out, matches QuestCraft Ultra 8 APK)
  const ENTRY_MS = 4800;
  const LAUNCH_MS = 4200;
  let entryStart = reduce ? 0 : performance.now();

  // Stop transition state
  let transitionId = 0;
  let inTransit = false;
  let dipAmount = 0;

  // Auto-tour state
  let autoTour = false;
  let autoStepIdx = 0;
  let autoStepStart = 0;
  let autoBaseYaw = 0;
  const AUTO_DWELL_MS = 5200;

  const stopButtons = Array.from(document.querySelectorAll("[data-stop]"));
  const stopNameEl = $("name");
  const moodBtn = $("mood-toggle");
  const moodLabelEl = $("mood-label");
  const autoBtn = $("auto-toggle");
  const autoLabelEl = $("auto-label");
  const hideBtn = $("hide");
  const showBtn = $("show");
  const topBar = $("tour-top");
  const dockBar = $("tour-dock");

  function draw(sec) {
    const t = typeof sec === "number" ? sec : performance.now() / 1000;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.65, 2250 / Math.max(window.innerWidth, 1));
    const w = Math.max(1, Math.round(window.innerWidth * ratio));
    const ht = Math.max(1, Math.round(window.innerHeight * ratio));
    if (canvas.width !== w || canvas.height !== ht) {
      canvas.width = w;
      canvas.height = ht;
    }
    g.viewport(0, 0, w, ht);

    const fy = ht > w ? 0.87 : 0.612;
    const fx = (fy * w) / ht;
    g.uniform4f(loc("frustum"), -fx, fx, -fy, fy);
    g.uniform1i(loc("linearOut"), 0);
    g.uniform1f(loc("seconds"), t);

    if (hourOverride !== null) {
      g.uniform1f(loc("night"), hourOverride > 24.5 ? 1 : 0);
      g.uniform1f(loc("localHour"), hourOverride);
    } else {
      g.uniform1f(loc("night"), nightBlend);
      g.uniform1f(loc("localHour"), -1);
    }

    g.uniform1f(loc("fade"), 0);
    const launchLoc = loc("uLaunchProgress");
    if (launchLoc) g.uniform1f(launchLoc, 0);
    let ep = 0;
    if (entryStart > 0) {
      const elapsed = performance.now() - entryStart;
      if (elapsed >= ENTRY_MS) {
        entryStart = 0;
      } else {
        ep = 1 - elapsed / ENTRY_MS;
      }
    }
    const entryLoc = loc("uEntryProgress");
    if (entryLoc) g.uniform1f(entryLoc, ep);
    g.uniform3f(loc("eyeP"), 0, 1.56, 0);

    const s = stops[which];
    g.uniform4f(loc("retreatPose"), s[1], s[2] - 1.56, -s[3] - 1.69, (s[4] * Math.PI) / 180);
    g.uniform3f(loc("retreatState"), dipAmount, 1, 0);

    const sx = Math.sin(pitch / 2);
    const cx = Math.cos(pitch / 2);
    const sy = Math.sin(yaw / 2);
    const cy = Math.cos(yaw / 2);
    g.uniform4f(loc("eyeQ"), sx * cy, sy * cx, sx * sy, cx * cy);

    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.drawElements(g.TRIANGLES, h[2], g.UNSIGNED_INT, 0);
  }

  function updateUI() {
    const s = stops[which];
    if (stopNameEl) stopNameEl.textContent = s[0];
    stopButtons.forEach((btn) => {
      const idx = Number(btn.getAttribute("data-stop"));
      const active = idx === which;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    const isAurora = nightTarget >= 0.5;
    if (moodBtn) {
      moodBtn.classList.toggle("is-aurora", isAurora);
      moodBtn.setAttribute("aria-pressed", isAurora ? "true" : "false");
      moodBtn.setAttribute("aria-label", isAurora ? "Switch to Golden Sunset" : "Switch to Night Aurora");
    }
    if (moodLabelEl) {
      moodLabelEl.textContent = isAurora ? "Aurora" : "Sunset";
    }

    if (autoBtn) {
      autoBtn.classList.toggle("is-playing", autoTour);
      autoBtn.setAttribute("aria-pressed", autoTour ? "true" : "false");
    }
    if (autoLabelEl) {
      autoLabelEl.textContent = autoTour ? "Pause" : "Auto-Tour";
    }
  }

  function stopAutoTour() {
    if (!autoTour) return;
    autoTour = false;
    updateUI();
  }

  function goToStop(i, fromAuto) {
    if (i < 0 || i >= stops.length) return;
    if (!fromAuto) stopAutoTour();
    hourOverride = null;
    inTransit = true;
    const id = ++transitionId;
    const start = performance.now();
    const duration = reduce ? 1 : 460;
    let switched = false;

    function step(now) {
      if (id !== transitionId) return;
      const p = Math.min(1, (now - start) / duration);
      if (p >= 0.5 && !switched) {
        which = i;
        yaw = 0;
        pitch = stops[i][7] || 0;
        autoBaseYaw = 0;
        autoStepStart = now;
        updateUI();
        switched = true;
      }
      dipAmount = p < 1 ? Math.min(1, (1 - Math.abs(2 * p - 1)) * 1.35) : 0;
      draw(now / 1000);
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        dipAmount = 0;
        inTransit = false;
      }
    }
    requestAnimationFrame(step);
  }

  function toggleMood() {
    hourOverride = null;
    nightTarget = nightTarget >= 0.5 ? 0 : 1;
    if (reduce) {
      nightBlend = nightTarget;
      draw();
    }
    updateUI();
  }

  function toggleAutoTour() {
    autoTour = !autoTour;
    if (autoTour) {
      const currentPos = autoSequence.indexOf(which);
      autoStepIdx = currentPos >= 0 ? currentPos : 0;
      autoStepStart = performance.now();
      autoBaseYaw = yaw;
      if (currentPos < 0) {
        goToStop(autoSequence[0], true);
      }
    }
    updateUI();
  }

  function setChromeHidden(hidden) {
    if (topBar) topBar.hidden = hidden;
    if (dockBar) dockBar.hidden = hidden;
    if (showBtn) showBtn.hidden = !hidden;
  }

  stopButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-stop"));
      if (!Number.isNaN(idx)) goToStop(idx, false);
    });
  });

  if (moodBtn) moodBtn.addEventListener("click", toggleMood);
  if (autoBtn) autoBtn.addEventListener("click", toggleAutoTour);
  if (hideBtn) hideBtn.addEventListener("click", () => setChromeHidden(true));
  if (showBtn) showBtn.addEventListener("click", () => setChromeHidden(false));

  canvas.addEventListener("pointerdown", (e) => {
    stopAutoTour();
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    yaw += (drag[0] - e.clientX) * 0.0042;
    pitch = Math.max(-1.42, Math.min(1.42, pitch + (drag[1] - e.clientY) * 0.0042));
    drag = [e.clientX, e.clientY];
    draw();
  });

  function endDrag() {
    drag = null;
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("lostpointercapture", endDrag);

  window.addEventListener("resize", () => draw());

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setChromeHidden(false);
      goToStop(0, false);
    } else if (e.key === "ArrowLeft") {
      stopAutoTour();
      yaw -= Math.PI / 4;
      draw();
    } else if (e.key === "ArrowRight") {
      stopAutoTour();
      yaw += Math.PI / 4;
      draw();
    } else if (e.key >= "1" && e.key <= "9") {
      goToStop(Number(e.key) - 1, false);
    }
  });

  // Keep review helper for automated still capture
  window.review = function (i, a, p, n, sec) {
    stopAutoTour();
    which = i;
    yaw = a;
    pitch = p;
    hourOverride = n;
    entryStart = 0;
    dipAmount = 0;
    draw(typeof sec === "number" ? sec : 5);
    return [g.getError(), canvas.toDataURL("image/jpeg", 0.96)];
  };

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    showUnavailable();
  });
  canvas.addEventListener("webglcontextrestored", () => window.location.reload());

  // Initial render wrapped in try/catch
  try {
    updateUI();
    draw();
    if (stillEl) stillEl.hidden = true;
  } catch (_err) {
    showUnavailable();
    return;
  }

  let prevFrame = 0;
  function animate(now) {
    if (!document.hidden && now - prevFrame >= 30) {
      const dt = Math.min(0.1, (now - (prevFrame || now)) / 1000);
      prevFrame = now;

      let needsDraw = !inTransit && !drag;

      // Smooth Sunset <-> Aurora crossfade (~0.9s)
      if (Math.abs(nightTarget - nightBlend) > 0.002) {
        const dir = nightTarget > nightBlend ? 1 : -1;
        nightBlend = Math.max(0, Math.min(1, nightBlend + dir * dt * 1.15));
        needsDraw = true;
      } else if (nightBlend !== nightTarget) {
        nightBlend = nightTarget;
        needsDraw = true;
      }

      // Smooth Auto-Tour gentle pan + stop advance
      if (autoTour && !inTransit && !drag) {
        const elapsed = now - autoStepStart;
        const panPhase = Math.min(1, elapsed / AUTO_DWELL_MS);
        yaw = autoBaseYaw + Math.sin(panPhase * Math.PI) * 0.24;
        if (elapsed >= AUTO_DWELL_MS) {
          autoStepIdx = (autoStepIdx + 1) % autoSequence.length;
          goToStop(autoSequence[autoStepIdx], true);
        }
        needsDraw = true;
      }

      if (needsDraw && !inTransit && !drag) {
        draw(now / 1000);
      }
    }
    requestAnimationFrame(animate);
  }

  if (!reduce) {
    requestAnimationFrame(animate);
  }
})();
