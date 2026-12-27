(function () {
  var vid = document.getElementById("hero-video");
  var btn = document.getElementById("hero-sound-btn");
  if (!vid || !btn) return;
  function sync() {
    var muted = vid.muted;
    btn.setAttribute("aria-pressed", muted ? "false" : "true");
    btn.setAttribute("aria-label", muted ? "Unmute hero video" : "Mute hero video");
    var lbl = btn.querySelector(".hero-sound-label");
    if (lbl) lbl.textContent = muted ? "Muted" : "Sound On";
    btn.classList.toggle("is-unmuted", !muted);
  }
  btn.addEventListener("click", function () {
    vid.muted = !vid.muted;
    if (vid.paused) vid.play().catch(function () {});
    sync();
  });
  sync();
})();
