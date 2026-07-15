/* js/storage.js
   Thin persistence layer. Everything goes through here so that
   swapping localStorage for a real backend API later only means
   rewriting this one file (each function already returns/accepts
   plain JSON-serialisable objects, mirroring what a REST API
   would send/receive).
*/
window.Storage_ = (function () {
  const KEYS = {
    users: "lp_users",
    session: "lp_session",
    bookmarks: (uid) => `lp_bookmarks_${uid}`,
    progress: (uid) => `lp_progress_${uid}`
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.error("Storage read failed", key, e);
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error("Storage write failed", key, e);
      return false;
    }
  }

  /* ---------- Auth (demo only, see README security note) ---------- */
  function getUsers() { return read(KEYS.users, []); }
  function saveUsers(users) { return write(KEYS.users, users); }

  function signup({ name, email, password }) {
    const users = getUsers();
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: "An account with that email already exists." };
    }
    const user = { id: "u_" + Date.now(), name, email, password };
    users.push(user);
    saveUsers(users);
    setSession(user);
    return { ok: true, user };
  }

  function login({ email, password }) {
    const users = getUsers();
    const user = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
    if (!user) return { ok: false, error: "Invalid email or password." };
    setSession(user);
    return { ok: true, user };
  }

  function setSession(user) {
    write(KEYS.session, { id: user.id, name: user.name, email: user.email });
  }
  function getSession() { return read(KEYS.session, null); }
  function logout() { localStorage.removeItem(KEYS.session); }

  /* ---------- Bookmarks ---------- */
  function getBookmarks(uid, videoId) {
    const all = read(KEYS.bookmarks(uid), []);
    return videoId ? all.filter((b) => b.videoId === videoId) : all;
  }
  function addBookmark(uid, { videoId, name, timestamp }) {
    const all = read(KEYS.bookmarks(uid), []);
    const bookmark = {
      id: "bm_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      videoId,
      name: (name || "").trim(),
      timestamp,
      createdAt: new Date().toISOString()
    };
    all.push(bookmark);
    write(KEYS.bookmarks(uid), all);
    return bookmark;
  }
  function updateBookmark(uid, id, patch) {
    const all = read(KEYS.bookmarks(uid), []);
    const idx = all.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...patch };
    write(KEYS.bookmarks(uid), all);
    return all[idx];
  }
  function deleteBookmark(uid, id) {
    const all = read(KEYS.bookmarks(uid), []);
    write(KEYS.bookmarks(uid), all.filter((b) => b.id !== id));
  }

  /* ---------- Watch progress / continue watching ---------- */
  function getProgress(uid) { return read(KEYS.progress(uid), {}); }
  function getVideoProgress(uid, videoId) {
    return getProgress(uid)[videoId] || null;
  }
  function setVideoProgress(uid, videoId, { time, duration }) {
    const all = getProgress(uid);
    all[videoId] = { time, duration, updatedAt: new Date().toISOString() };
    write(KEYS.progress(uid), all);
  }

  return {
    signup, login, logout, getSession,
    getBookmarks, addBookmark, updateBookmark, deleteBookmark,
    getProgress, getVideoProgress, setVideoProgress
  };
})();
