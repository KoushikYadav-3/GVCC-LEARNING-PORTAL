/* js/protect.js
   Best-effort screenshot / screen-recording deterrence for the video
   player. The web platform gives no API to truly block a screenshot
   (OS-level capture happens outside the browser's control), so this
   module layers several deterrents and documents their real coverage
   in README.md. Call Protect.arm(container, user) when a video starts
   and Protect.disarm() when it stops.
*/
window.Protect = (function () {
  let armed = false;
  let container = null;
  let watermarkTimer = null;
  let devtoolsTimer = null;
  let listeners = [];

  function on(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    listeners.push([target, type, fn, opts]);
  }
  function offAll() {
    listeners.forEach(([t, ty, fn, opts]) => t.removeEventListener(ty, fn, opts));
    listeners = [];
  }

  function flashOverlay(message) {
    const overlay = container.querySelector(".protect-overlay");
    overlay.querySelector(".protect-overlay__msg").textContent = message;
    overlay.classList.add("is-active");
    clearTimeout(overlay._t);
    overlay._t = setTimeout(() => overlay.classList.remove("is-active"), 2200);
  }

  function pauseVideo() {
    const video = container.querySelector("video");
    if (video && !video.paused) video.pause();
  }

  function placeWatermark(user) {
    const wm = container.querySelector(".watermark-layer");
    if (!wm) return;
    wm.innerHTML = "";
    const label = `${user ? user.email : "guest"} • ${new Date().toLocaleString()}`;
    for (let i = 0; i < 8; i++) {
      const span = document.createElement("span");
      span.className = "watermark-tile";
      span.textContent = label;
      wm.appendChild(span);
    }
  }

  function arm(el, user) {
    container = el;
    armed = true;
    placeWatermark(user);
    watermarkTimer = setInterval(() => placeWatermark(user), 15000);

    // Discourage right-click "save video as" / inspect on the player
    on(container, "contextmenu", (e) => { e.preventDefault(); flashOverlay("Right-click is disabled on lecture videos."); });

    // Disable text/element selection inside the player
    on(container, "selectstart", (e) => e.preventDefault());

    // Detect PrintScreen key (Windows) — cannot block the OS capture,
    // but we can react: blank the video for a moment and warn.
    on(document, "keyup", (e) => {
      if (!armed) return;
      if (e.key === "PrintScreen") {
        pauseVideo();
        container.classList.add("is-shielded");
        flashOverlay("Screenshot detected — playback paused.");
        navigator.clipboard && navigator.clipboard.writeText("").catch(() => {});
        setTimeout(() => container.classList.remove("is-shielded"), 1500);
      }
    });

    // Common screen-recording / devtools shortcuts — best-effort block
    on(document, "keydown", (e) => {
      if (!armed) return;
      const combo =
        e.key === "F12" ||
        (e.ctrlKey && e.shiftKey && ["I", "J", "C"].includes(e.key.toUpperCase())) ||
        (e.metaKey && e.altKey && ["I", "J", "C"].includes(e.key.toUpperCase())) ||
        (e.ctrlKey && ["s", "S", "u", "U", "p", "P"].includes(e.key));
      if (combo) {
        e.preventDefault();
        flashOverlay("This action is disabled while viewing course content.");
      }
    });

    // Tab switch / app switch (also fires on many OS screenshot tools
    // that briefly change window focus) → pause + shield
    on(document, "visibilitychange", () => {
      if (!armed) return;
      if (document.hidden) {
        pauseVideo();
        container.classList.add("is-shielded");
      } else {
        container.classList.remove("is-shielded");
      }
    });
    on(window, "blur", () => { if (armed) container.classList.add("is-shielded"); });
    on(window, "focus", () => { if (armed) container.classList.remove("is-shielded"); });

    // Crude devtools-open heuristic (viewport vs outer size gap)
    devtoolsTimer = setInterval(() => {
      const gap = window.outerWidth - window.innerWidth > 180 ||
                  window.outerHeight - window.innerHeight > 180;
      if (gap) { pauseVideo(); flashOverlay("Close developer tools to continue watching."); }
    }, 1500);
  }

  function disarm() {
    armed = false;
    offAll();
    clearInterval(watermarkTimer);
    clearInterval(devtoolsTimer);
    if (container) container.classList.remove("is-shielded");
    container = null;
  }

  return { arm, disarm };
})();
