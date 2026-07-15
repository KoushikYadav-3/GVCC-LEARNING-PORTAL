/* js/videos.js
   Static course catalog for the Learning Portal demo.

   Video files: the classic Blender Foundation open-movie shorts
   (CC-BY licensed), used purely as stand-in "lecture" footage so the
   portal has real playable video. They're served from a single,
   long-lived Internet Archive item (archive.org/details/Sintel_201709)
   rather than the old Google "gtv-videos-bucket" test URLs, which
   Google has since revoked public access to. Swap `src` for your own
   lecture URLs / API-served signed URLs in production.

   Thumbnails: generated locally as inline SVG data URIs (see
   makeThumb below) instead of fetched from the network, so the
   catalog renders identically with zero external image requests.
*/
function makeThumb(letter, hex1, hex2) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="225">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${hex1}"/>
          <stop offset="100%" stop-color="${hex2}"/>
        </linearGradient>
      </defs>
      <rect width="400" height="225" fill="url(#g)"/>
      <circle cx="340" cy="35" r="70" fill="rgba(255,255,255,0.08)"/>
      <circle cx="30" cy="200" r="90" fill="rgba(0,0,0,0.12)"/>
      <text x="50%" y="58%" font-family="Georgia, serif" font-size="72" font-weight="600"
            fill="rgba(255,255,255,0.92)" text-anchor="middle" dominant-baseline="middle">${letter}</text>
    </svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

const ARCHIVE_BASE = "https://archive.org/download/Sintel_201709/";

window.CATALOG = [
  {
    id: "v1",
    title: "Intro to Data Structures",
    instructor: "Dr. A. Rao",
    subject: "Computer Science",
    duration: "9:56",
    thumb: makeThumb("CS", "#2A3F6B", "#4E6FAE"),
    src: ARCHIVE_BASE + encodeURIComponent("Big Buck Bunny.mp4"),
    description: "Arrays, linked lists and why the shape of your data decides the shape of your code."
  },
  {
    id: "v2",
    title: "Algorithms: Sorting Fundamentals",
    instructor: "Dr. A. Rao",
    subject: "Computer Science",
    duration: "10:53",
    thumb: makeThumb("CS", "#233A5C", "#3E5A8F"),
    src: ARCHIVE_BASE + encodeURIComponent("Elephants Dream.mp4"),
    description: "Bubble, merge and quick sort compared side by side, with complexity intuition."
  },
  {
    id: "v3",
    title: "Physics: Kinematics in One Dimension",
    instructor: "Prof. S. Iyer",
    subject: "Physics",
    duration: "12:14",
    thumb: makeThumb("PH", "#1C4A45", "#2E7D6E"),
    src: ARCHIVE_BASE + encodeURIComponent("Tears of Steel.mp4"),
    description: "Position, velocity and acceleration — building the equations from first principles."
  },
  {
    id: "v4",
    title: "Organic Chemistry: Bonding Basics",
    instructor: "Dr. M. Fernandes",
    subject: "Chemistry",
    duration: "12:11",
    thumb: makeThumb("CH", "#2F5738", "#5E9A5A"),
    src: ARCHIVE_BASE + encodeURIComponent("Cosmos Laundromat.mp4"),
    description: "Why carbon forms four bonds, and how that one fact explains an entire field."
  },
  {
    id: "v5",
    title: "World History: The Silk Road",
    instructor: "Prof. K. Menon",
    subject: "History",
    duration: "14:48",
    thumb: makeThumb("HI", "#5C3B1E", "#A9743D"),
    src: ARCHIVE_BASE + encodeURIComponent("Sintel.mp4"),
    description: "Trade routes that moved more than silk — ideas, disease, and religion across continents."
  },
  {
    id: "v6",
    title: "English Literature: Reading Poetry Closely",
    instructor: "Dr. N. Sharma",
    subject: "English",
    duration: "9:56",
    thumb: makeThumb("EN", "#5C2A3E", "#A6486B"),
    src: ARCHIVE_BASE + encodeURIComponent("Big Buck Bunny.mp4"),
    description: "A line-by-line technique for unpacking meter, imagery and tone under exam pressure."
  }
];
