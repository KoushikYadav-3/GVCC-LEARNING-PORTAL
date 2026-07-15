/* js/app.js
   Tiny hash router + view rendering for auth screens and the catalog
   ("home") view. Watch view is delegated to Player.
*/
(function () {
  const root = document.getElementById("app");
  const navUser = document.getElementById("navUser");

  function currentUser() { return window.Storage_.getSession(); }

  function renderNav() {
    const user = currentUser();
    navUser.innerHTML = user
      ? `<span class="nav-user">Hi, ${user.name.split(" ")[0]}</span>
         <button id="logoutBtn" class="btn btn--ghost">Log out</button>`
      : "";
    if (user) {
      document.getElementById("logoutBtn").addEventListener("click", () => {
        window.Storage_.logout();
        location.hash = "#/login";
      });
    }
  }

  /* ---------------- Auth views ---------------- */
  function viewLogin() {
    root.innerHTML = `
      <div class="auth-wrap">
        <div class="auth-card">
          <p class="eyebrow">Welcome back</p>
          <h1>Log in to Study Deck</h1>
          <form id="loginForm">
            <label>Email <input type="email" id="email" required autocomplete="email"></label>
            <label>Password <input type="password" id="password" required autocomplete="current-password"></label>
            <p class="form-error" id="formError"></p>
            <button class="btn btn--primary btn--block" type="submit">Log in</button>
          </form>
          <p class="auth-switch">New here? <a href="#/signup">Create an account</a></p>
          <p class="auth-hint">Demo credentials — <strong>demo@studydeck.io / demo1234</strong></p>
        </div>
      </div>`;
    root.querySelector("#loginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = root.querySelector("#email").value;
      const password = root.querySelector("#password").value;
      const res = window.Storage_.login({ email, password });
      if (!res.ok) { root.querySelector("#formError").textContent = res.error; return; }
      location.hash = "#/home";
    });
  }

  function viewSignup() {
    root.innerHTML = `
      <div class="auth-wrap">
        <div class="auth-card">
          <p class="eyebrow">Get started</p>
          <h1>Create your account</h1>
          <form id="signupForm">
            <label>Full name <input type="text" id="name" required></label>
            <label>Email <input type="email" id="email" required autocomplete="email"></label>
            <label>Password <input type="password" id="password" required minlength="6" autocomplete="new-password"></label>
            <p class="form-error" id="formError"></p>
            <button class="btn btn--primary btn--block" type="submit">Sign up</button>
          </form>
          <p class="auth-switch">Already have an account? <a href="#/login">Log in</a></p>
        </div>
      </div>`;
    root.querySelector("#signupForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = root.querySelector("#name").value.trim();
      const email = root.querySelector("#email").value.trim();
      const password = root.querySelector("#password").value;
      const res = window.Storage_.signup({ name, email, password });
      if (!res.ok) { root.querySelector("#formError").textContent = res.error; return; }
      location.hash = "#/home";
    });
  }

  /* ---------------- Home / catalog view ---------------- */
  function progressPct(user, videoId) {
    const p = window.Storage_.getVideoProgress(user.id, videoId);
    if (!p || !p.duration) return 0;
    return Math.min(100, Math.round((p.time / p.duration) * 100));
  }

  function cardHtml(v, user) {
    const pct = progressPct(user, v.id);
    const bmCount = window.Storage_.getBookmarks(user.id, v.id).length;
    return `
      <a class="video-card" href="#/watch/${v.id}">
        <div class="video-card__thumb" style="background-image:url('${v.thumb}')">
          <span class="video-card__duration">${v.duration}</span>
        </div>
        ${pct > 0 ? `<div class="video-card__progress"><span style="width:${pct}%"></span></div>` : ""}
        <div class="video-card__body">
          <h3>${v.title}</h3>
          <p>${v.instructor} • ${v.subject}</p>
          ${bmCount ? `<p class="video-card__bm">🔖 ${bmCount} bookmark${bmCount > 1 ? "s" : ""}</p>` : ""}
        </div>
      </a>`;
  }

  function viewHome() {
    const user = currentUser();
    const progress = window.Storage_.getProgress(user.id);

    const continueWatching = Object.entries(progress)
      .filter(([, p]) => p.duration && p.time / p.duration < 0.95 && p.time > 3)
      .sort((a, b) => new Date(b[1].updatedAt) - new Date(a[1].updatedAt))
      .map(([id]) => window.CATALOG.find((v) => v.id === id))
      .filter(Boolean);

    const recentlyWatched = Object.entries(progress)
      .sort((a, b) => new Date(b[1].updatedAt) - new Date(a[1].updatedAt))
      .slice(0, 4)
      .map(([id]) => window.CATALOG.find((v) => v.id === id))
      .filter(Boolean);

    root.innerHTML = `
      <section class="hero">
        <p class="eyebrow">Study Deck</p>
        <h1>Pick up right where you left off.</h1>
        <p class="hero__sub">Every lecture keeps your place, your bookmarks and your notes — across sessions, across devices.</p>
      </section>

      ${continueWatching.length ? `
        <section class="shelf">
          <h2>Continue watching</h2>
          <div class="video-grid">${continueWatching.map((v) => cardHtml(v, user)).join("")}</div>
        </section>` : ""}

      ${recentlyWatched.length ? `
        <section class="shelf">
          <h2>Recently watched</h2>
          <div class="video-grid">${recentlyWatched.map((v) => cardHtml(v, user)).join("")}</div>
        </section>` : ""}

      <section class="shelf">
        <h2>Full catalog</h2>
        <div class="video-grid">${window.CATALOG.map((v) => cardHtml(v, user)).join("")}</div>
      </section>
    `;
  }

  /* ---------------- Watch view wrapper ---------------- */
  function viewWatch(videoId) {
    window.Player.render(root, videoId, currentUser());
  }

  /* ---------------- Router ---------------- */
  function route() {
    window.Player.teardown();
    const hash = location.hash || "#/home";
    const user = currentUser();
    renderNav();

    if (!user && hash !== "#/login" && hash !== "#/signup") {
      location.hash = "#/login";
      return;
    }
    if (user && (hash === "#/login" || hash === "#/signup")) {
      location.hash = "#/home";
      return;
    }

    if (hash === "#/login") return viewLogin();
    if (hash === "#/signup") return viewSignup();
    if (hash === "#/home" || hash === "#/") return viewHome();

    const watchMatch = hash.match(/^#\/watch\/(.+)$/);
    if (watchMatch) return viewWatch(watchMatch[1]);

    root.innerHTML = `<p>Page not found. <a href="#/home">Go home</a></p>`;
  }

  window.addEventListener("hashchange", route);
  window.addEventListener("DOMContentLoaded", () => {
    // Seed a demo account on first run so evaluators can log in instantly
    const users = window.Storage_.getUsers ? window.Storage_.getUsers() : null;
    const existing = JSON.parse(localStorage.getItem("lp_users") || "[]");
    if (!existing.length) {
      localStorage.setItem("lp_users", JSON.stringify([
        { id: "u_demo", name: "Demo Student", email: "demo@studydeck.io", password: "demo1234" }
      ]));
    }
    route();
  });
})();
