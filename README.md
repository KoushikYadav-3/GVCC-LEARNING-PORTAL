# Study Deck — Learning Portal

A lightweight learning portal built for the GVCC assignment: students log in, browse
a video catalog, watch lectures, drop multiple timestamped bookmarks per video, and
resume any video exactly where they (or a bookmark) left off.

Built with **plain HTML / CSS / JavaScript** (no framework, no build step) so it can
be reviewed by opening one file, while still being structured like a real front-end
project (separate modules for storage, auth, the player, and screenshot protection).
Persistence uses the browser's `localStorage`, wrapped behind a small data-access
module (`js/storage.js`) so it can be swapped for real REST/API calls without
touching any UI code.

---

## 1. Features

### Core requirements
- **Learning portal**: catalog of lecture videos with subject, instructor and thumbnail.
- **Video player**: custom seek bar, play/pause, time display.
- **Multiple bookmarks per video**: each bookmark stores `videoId`, `timestamp`,
  optional `name`, and `createdAt`.
- **Bookmark list**: shown beside the player, sorted by timestamp.
- **Resume from bookmark**: clicking a bookmark seeks the `<video>` element to that
  exact `currentTime` and plays — not from `00:00`.
- **Persistent storage**: bookmarks and watch progress persist per logged-in user in
  `localStorage` (survives refresh / browser restart).
- **Screenshot protection**: layered, best-effort deterrents (see §5 for exactly what
  is and isn't achievable on the web platform).

### Bonus features implemented
- Edit (rename) and delete bookmarks.
- Bookmark titles/notes (the optional `name` field).
- **Continue Watching** shelf on the home page (videos >3s in, <95% complete).
- **Watch progress indicator** — a thin progress bar on every video card.
- **Recently watched** shelf, sorted by last-viewed time.
- Mock **authentication** (signup/login/logout) so bookmarks and progress are scoped
  per student.
- **Responsive UI** — single-column layout and reflowed sidebar under 860px.
- A seek-bar with amber **tick marks** at each bookmark position — a literal
  "bookmarked page" visual, click any tick to jump there.

---

## 2. Getting started

No dependencies, no build step.

```bash
# from the project folder
python3 -m http.server 8080
# then open http://localhost:8080 in a browser
```

(Opening `index.html` directly by double-clicking also works in most browsers, since
all scripts are plain `<script>` tags with no ES module / CORS requirements — a local
server is only recommended because some browsers restrict `localStorage` on the
`file://` origin.)

**Demo login** (seeded automatically on first load):
```
Email:    demo@studydeck.io
Password: demo1234
```
Or click **Create an account** to sign up as a new student.

### If videos don't play

The catalog streams from Internet Archive (`archive.org`), a stable public host —
but if your network blocks that domain (school/office wifi, some countries, a strict
firewall), or you'd rather not depend on any external service at all, swap in your
own local video files:

1. Create a `videos/` folder inside `learning-portal/` and drop in your `.mp4` files.
2. Open `js/videos.js` and change the relevant `src` line(s) from the archive.org URL
   to a relative path, e.g. `src: "videos/lecture1.mp4"`.
3. Refresh the page — everything else (bookmarks, progress, protection) works
   identically with local files.

---

## 3. Project structure

```
learning-portal/
├── index.html          Shell page: nav bar + #app mount point
├── css/
│   └── styles.css       All styling (design tokens as CSS variables)
├── js/
│   ├── videos.js        Static course catalog (id, title, src, thumb, ...)
│   ├── storage.js        localStorage-backed data layer (auth, bookmarks, progress)
│   ├── protect.js       Screenshot / capture deterrence module
│   ├── player.js         Watch view: video element, seek bar, bookmark UI
│   └── app.js             Hash router + auth screens + home/catalog view
└── README.md
```

Each module attaches a single namespace to `window` (`Storage_`, `Protect`, `Player`,
`CATALOG`) instead of using loose global variables, keeping responsibilities
separated even without a bundler.

---

## 4. Data model

**Bookmark**
```json
{
  "id": "bm_1737000000000_42",
  "videoId": "v1",
  "name": "Formula derivation",
  "timestamp": 122,
  "createdAt": "2026-07-15T10:03:00.000Z"
}
```

**Watch progress** (one entry per video per user)
```json
{ "time": 245.8, "duration": 596, "updatedAt": "2026-07-15T10:05:00.000Z" }
```

If this were wired to a backend, these two shapes map directly onto
`POST /videos/:id/bookmarks` and `PUT /videos/:id/progress` — the localStorage
functions in `storage.js` are intentionally written as if they were already
async API calls, so migrating is mostly replacing the function bodies.

---

## 5. Screenshot protection — approach & honest limitations

**There is no web API that can block an OS-level screenshot or a phone's screen
recorder.** Any product (including major streaming/EdTech platforms) that appears to
prevent this is really doing the same thing this project does: raise the cost of
casual leaking rather than make it technically impossible. This portal layers
several deterrents and documents exactly what each one does:

| Mechanism | What it does | Coverage |
|---|---|---|
| Dynamic watermark overlay | Tiles the logged-in student's email + timestamp across the video | Doesn't block a screenshot, but makes any leaked frame traceable to the account that took it |
| `PrintScreen` keydown listener | Pauses video, blanks the frame, clears clipboard, shows a warning | Windows only; the OS has usually already copied the frame to the clipboard by the time JS sees the key |
| Window `blur` / `visibilitychange` | Pauses & blurs the player when the tab loses focus | Catches most external screenshot tools that steal window focus |
| DevTools-size heuristic | Detects a large gap between `outerWidth/Height` and `innerWidth/Height`, pauses playback | Heuristic only — can be bypassed by an undocked DevTools window |
| `contextmenu` disabled on player | Blocks right-click → "Save video as" | Doesn't stop DevTools → Network tab, or OS-level capture |
| `controlsList="nodownload"`, `disablePictureInPicture`, `user-select:none` | Removes the easiest, one-click download/copy paths | Cosmetic — a determined user can still access the raw `<video src>` |
| Keyboard shortcut interception (`Ctrl+S`, `Ctrl+Shift+I`, `F12`, …) | `preventDefault()`s common save/inspect shortcuts | Browser-dependent; some browsers don't let pages intercept these at all |

**What would close the remaining gaps in a production system** — none of which are
achievable in a static front-end demo:
- Server-signed, short-lived, per-user streaming URLs (so a captured URL expires).
- DRM (Widevine/FairPlay/PlayReady) via Media Source Extensions + EME — the only
  mechanism that meaningfully resists frame extraction, at the cost of needing a
  license server.
- Native mobile apps can use platform APIs (`UIScreen.capturedDidChangeNotification`
  on iOS, `FLAG_SECURE` on Android) to *actually* block screenshots/recording —
  something no web page can do, which is why this is called out as a platform
  limitation rather than a bug.

---

## 6. Security note on the demo auth

Signup/login is intentionally minimal (plaintext password compared in
`localStorage`) so the assignment's UX/functionality can be evaluated without
standing up a backend. **Do not reuse this auth code as-is in production** — a real
deployment should hash passwords server-side (bcrypt/argon2), issue signed
session tokens (JWT or server sessions), and never store credentials client-side.

---

## 7. Suggested next steps (if extending to a full stack)

- Swap `js/storage.js` for `fetch()` calls against a Node/Express + MongoDB (or
  Django/Spring Boot) API — the function signatures are already shaped like a
  REST client.
- Move video files to authenticated, signed storage (S3/Cloud Storage) instead of
  public test URLs.
- Add real DRM/token-gated streaming per §5.
- Add a "notes" field per bookmark (schema already has room via `name`, could add
  `note`).
