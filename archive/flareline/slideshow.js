/* Flareline Pulse slideshow: fade/slide, auto-advance, swipe, keyboard, reduced motion. */
(function () {
  var root = document.getElementById("slideshow");
  if (!root) return;
  var stage = root.querySelector(".slideshow-stage");
  var slides = Array.prototype.slice.call(root.querySelectorAll(".slide"));
  var dots = Array.prototype.slice.call(root.querySelectorAll(".slide-dot"));
  var pill = root.querySelector(".slide-pill");
  var caption = root.querySelector(".slide-caption");
  var count = root.querySelector(".slide-count");
  var n = slides.length;
  if (!n) return;
  var index = 0;
  var timer = null;
  var DELAY = 5000;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  var paused = false;

  function pad(v) { return (v < 10 ? "0" : "") + v; }

  function show(next, dir) {
    next = (next + n) % n;
    if (next === index) return;
    var prev = index;
    index = next;
    slides.forEach(function (s, i) {
      s.classList.remove("is-active", "is-before");
      if (i === prev && dir > 0) s.classList.add("is-before");
      s.setAttribute("aria-hidden", i === index ? "false" : "true");
    });
    slides[index].classList.add("is-active");
    dots.forEach(function (d, i) {
      d.setAttribute("aria-selected", i === index ? "true" : "false");
      d.tabIndex = i === index ? 0 : -1;
    });
    var s = slides[index];
    if (pill) pill.textContent = s.getAttribute("data-pill") || "";
    if (caption) caption.textContent = s.getAttribute("data-caption") || "";
    if (count) count.textContent = pad(index + 1) + " / " + pad(n);
  }

  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function start() {
    stop();
    if (paused || (reduce && reduce.matches) || document.hidden) return;
    timer = setInterval(function () { show(index + 1, 1); }, DELAY);
  }
  function go(delta) { show(index + delta, delta); start(); }

  root.querySelector(".slide-prev").addEventListener("click", function () { go(-1); });
  root.querySelector(".slide-next").addEventListener("click", function () { go(1); });
  dots.forEach(function (d, i) {
    d.addEventListener("click", function () { show(i, i > index ? 1 : -1); start(); });
  });

  root.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    else if (e.key === "Home") { e.preventDefault(); show(0, -1); start(); }
    else if (e.key === "End") { e.preventDefault(); show(n - 1, 1); start(); }
  });

  function pause() { paused = true; stop(); }
  function resume() { paused = false; start(); }
  root.addEventListener("mouseenter", pause);
  root.addEventListener("mouseleave", resume);
  root.addEventListener("focusin", pause);
  root.addEventListener("focusout", function (e) {
    if (!root.contains(e.relatedTarget)) resume();
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
  if (reduce && reduce.addEventListener) reduce.addEventListener("change", start);

  var x0 = null, y0 = null, id = null;
  stage.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    x0 = e.clientX; y0 = e.clientY; id = e.pointerId;
  });
  stage.addEventListener("pointerup", function (e) {
    if (x0 === null || e.pointerId !== id) return;
    var dx = e.clientX - x0, dy = e.clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? 1 : -1);
  });
  stage.addEventListener("pointercancel", function () { x0 = null; });

  start();
})();
