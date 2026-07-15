/* js/player.js
   Renders the watch view: video element, custom seek bar with
   bookmark tick-marks, bookmark creation form, and the bookmark list.
*/
window.Player = (function () {
  let currentVideo = null;
  let video = null;
  let progressSaveTimer = null;

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }
  function parseTimeInput(str) {
    // accepts "mm:ss", "hh:mm:ss" or raw seconds
    if (/^\d+$/.test(str.trim())) return parseInt(str.trim(), 10);
    const parts = str.trim().split(":").map((p) => parseInt(p, 10));
    if (parts.some(isNaN)) return null;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return null;
  }

  function render(root, videoId, user) {
    currentVideo = window.CATALOG.find((v) => v.id === videoId);
    if (!currentVideo) { root.innerHTML = "<p>Video not found.</p>"; return; }

    const resume = window.Storage_.getVideoProgress(user.id, videoId);

    root.innerHTML = `
      <a href="#/home" class="back-link">&larr; Back to catalog</a>
      <div class="watch-layout">
        <div class="watch-main">
          <div class="player-shell" id="playerShell">
            <div class="watermark-layer"></div>
            <video id="video" src="${currentVideo.src}" playsinline
                   controlsList="nodownload noremoteplayback" disablePictureInPicture></video>
            <div class="protect-overlay"><span class="protect-overlay__msg"></span></div>
            <div class="shield-notice">Playback paused for content protection</div>
          </div>
          <div class="seek-rail" id="seekRail">
            <div class="seek-rail__track"></div>
            <div class="seek-rail__fill" id="seekFill"></div>
            <div class="seek-rail__ticks" id="seekTicks"></div>
          </div>
          <div class="player-toolbar">
            <button id="playBtn" class="btn btn--icon" title="Play/Pause">▶</button>
            <span id="timeLabel" class="time-label">0:00 / 0:00</span>
            <button id="bookmarkNowBtn" class="btn btn--accent">+ Bookmark this moment</button>
          </div>

          <div class="video-meta">
            <h1>${currentVideo.title}</h1>
            <p class="video-meta__sub">${currentVideo.instructor} • ${currentVideo.subject}</p>
            <p class="video-meta__desc">${currentVideo.description}</p>
          </div>
        </div>

        <aside class="watch-side">
          <div class="panel">
            <h2>Add a bookmark</h2>
            <form id="bookmarkForm" class="bookmark-form">
              <label>Name <span class="muted">(optional)</span>
                <input type="text" id="bmName" maxlength="60" placeholder="e.g. Formula derivation">
              </label>
              <label>Timestamp
                <input type="text" id="bmTime" placeholder="mm:ss" required>
              </label>
              <button type="submit" class="btn btn--primary">Save bookmark</button>
            </form>
          </div>

          <div class="panel">
            <h2>Your bookmarks</h2>
            <ul id="bookmarkList" class="bookmark-list"></ul>
          </div>
        </aside>
      </div>
    `;

    video = root.querySelector("#video");
    const playerShell = root.querySelector("#playerShell");
    const playBtn = root.querySelector("#playBtn");
    const timeLabel = root.querySelector("#timeLabel");
    const seekRail = root.querySelector("#seekRail");
    const seekFill = root.querySelector("#seekFill");

    window.Protect.arm(playerShell, user);

    video.addEventListener("loadedmetadata", () => {
      if (resume && resume.time < video.duration - 3) {
        video.currentTime = resume.time;
      }
      renderTicks(root, videoId, user);
      updateTimeUI();
    });
    video.addEventListener("play", () => (playBtn.textContent = "⏸"));
    video.addEventListener("pause", () => (playBtn.textContent = "▶"));
    video.addEventListener("timeupdate", () => {
      updateTimeUI();
      if (!progressSaveTimer) {
        progressSaveTimer = setTimeout(() => {
          window.Storage_.setVideoProgress(user.id, videoId, {
            time: video.currentTime, duration: video.duration || 0
          });
          progressSaveTimer = null;
        }, 4000);
      }
    });
    video.addEventListener("ended", () => {
      window.Storage_.setVideoProgress(user.id, videoId, {
        time: video.duration, duration: video.duration
      });
    });

    playBtn.addEventListener("click", () => (video.paused ? video.play() : video.pause()));
    seekRail.addEventListener("click", (e) => {
      const rect = seekRail.getBoundingClientRect();
      const pct = (e.clientX - rect.left) / rect.width;
      if (video.duration) video.currentTime = pct * video.duration;
    });

    function updateTimeUI() {
      const pct = video.duration ? (video.currentTime / video.duration) * 100 : 0;
      seekFill.style.width = pct + "%";
      timeLabel.textContent = `${fmtTime(video.currentTime)} / ${fmtTime(video.duration)}`;
    }

    root.querySelector("#bookmarkNowBtn").addEventListener("click", () => {
      root.querySelector("#bmTime").value = fmtTime(video.currentTime);
      root.querySelector("#bmName").focus();
    });

    root.querySelector("#bookmarkForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = root.querySelector("#bmName").value;
      const timeStr = root.querySelector("#bmTime").value;
      const seconds = parseTimeInput(timeStr);
      if (seconds === null || seconds < 0) {
        alert("Enter a valid timestamp like mm:ss (e.g. 02:15).");
        return;
      }
      window.Storage_.addBookmark(user.id, { videoId, name, timestamp: seconds });
      root.querySelector("#bmName").value = "";
      root.querySelector("#bmTime").value = "";
      renderList(root, videoId, user);
      renderTicks(root, videoId, user);
    });

    renderList(root, videoId, user);
  }

  function renderTicks(root, videoId, user) {
    const ticksEl = root.querySelector("#seekTicks");
    if (!ticksEl || !video || !video.duration) return;
    const bookmarks = window.Storage_.getBookmarks(user.id, videoId);
    ticksEl.innerHTML = bookmarks.map((b) => {
      const pct = Math.min(100, (b.timestamp / video.duration) * 100);
      const label = b.name ? `${b.name} — ${fmtTime(b.timestamp)}` : fmtTime(b.timestamp);
      return `<div class="seek-tick" style="left:${pct}%" title="${label.replace(/"/g, "&quot;")}"></div>`;
    }).join("");
  }

  function renderList(root, videoId, user) {
    const listEl = root.querySelector("#bookmarkList");
    const bookmarks = window.Storage_.getBookmarks(user.id, videoId)
      .sort((a, b) => a.timestamp - b.timestamp);

    if (!bookmarks.length) {
      listEl.innerHTML = `<li class="empty-state">No bookmarks yet. Watch the video and drop a marker at any moment worth revisiting.</li>`;
      return;
    }

    listEl.innerHTML = bookmarks.map((b) => `
      <li class="bookmark-item" data-id="${b.id}">
        <button class="bookmark-item__jump" data-action="jump" data-time="${b.timestamp}">
          <span class="bookmark-item__time">${fmtTime(b.timestamp)}</span>
          <span class="bookmark-item__name">${b.name ? escapeHtml(b.name) : "Untitled bookmark"}</span>
        </button>
        <span class="bookmark-item__actions">
          <button data-action="edit" title="Rename">✎</button>
          <button data-action="delete" title="Delete">✕</button>
        </span>
      </li>
    `).join("");

    listEl.querySelectorAll("[data-action='jump']").forEach((btn) => {
      btn.addEventListener("click", () => {
        video.currentTime = parseFloat(btn.dataset.time);
        video.play();
      });
    });
    listEl.querySelectorAll("[data-action='delete']").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.closest(".bookmark-item").dataset.id;
        if (confirm("Delete this bookmark?")) {
          window.Storage_.deleteBookmark(user.id, id);
          renderList(root, videoId, user);
          renderTicks(root, videoId, user);
        }
      });
    });
    listEl.querySelectorAll("[data-action='edit']").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const item = btn.closest(".bookmark-item");
        const id = item.dataset.id;
        const current = window.Storage_.getBookmarks(user.id, videoId).find((b) => b.id === id);
        const next = prompt("Bookmark name:", current.name || "");
        if (next === null) return;
        window.Storage_.updateBookmark(user.id, id, { name: next.trim() });
        renderList(root, videoId, user);
        renderTicks(root, videoId, user);
      });
    });
  }

  function escapeHtml(str) {
    const d = document.createElement("div");
    d.textContent = str;
    return d.innerHTML;
  }

  function teardown() {
    window.Protect.disarm();
    if (video) { video.pause(); }
    video = null;
    currentVideo = null;
  }

  return { render, teardown, fmtTime };
})();
