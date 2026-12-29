(() => {
  "use strict";
  const thumbs = Array.from(document.querySelectorAll(".thumb"));
  const image = document.getElementById("gallery-image");
  const count = document.getElementById("gallery-count");
  const caption = document.getElementById("gallery-caption");
  const carousel = document.querySelector(".carousel");
  let current = 0;
  function select(index) {
    current = (index + thumbs.length) % thumbs.length;
    const t = thumbs[current];
    image.src = t.dataset.full;
    image.alt = t.dataset.alt;
    image.width = Number(t.dataset.width);
    image.height = Number(t.dataset.height);
    caption.textContent = t.dataset.caption;
    count.textContent = (current + 1) + " / " + thumbs.length;
    thumbs.forEach((thumb, i) => thumb.setAttribute("aria-pressed", String(i === current)));
  }
  thumbs.forEach((thumb, i) => thumb.addEventListener("click", () => select(i)));
  document.getElementById("prev").addEventListener("click", () => select(current - 1));
  document.getElementById("next").addEventListener("click", () => select(current + 1));
  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      select(current + (event.key === "ArrowRight" ? 1 : -1));
    }
  });
  const main = document.querySelector(".gallery-main");
  let start = null;
  main.addEventListener("touchstart", (event) => {
    start = { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY };
  }, { passive: true });
  main.addEventListener("touchend", (event) => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) select(current + (dx < 0 ? 1 : -1));
    start = null;
  }, { passive: true });
})();
