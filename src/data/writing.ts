import { strHash } from "@/util";

// Keep a post's print consistent across the homepage, archive and article.
const prints = [
  { image: "rocket.jpg", color: "#ff874c" },
  { image: "clock_motion.png", color: "#68dbf2" },
  { image: "text.png", color: "#fface1" },
];
const art: Record<string, number> = {
  "introducing-kmp-app-updater": 0,
  "post-react-compiler-coding-guide": 1,
  "high-performance-syntax-highlighting-with-css-highlights-api": 2,
  "detect-silence-using-web-audio": 1,
  "send-email-via-gmail-app": 0,
  "dont-use-usestate-to-handle-arrays-in-react": 2,
  "my-experience-in-building-my-own-programming-languages-for-fun-and-profit": 2,
  "gsoc-2020-mit-app-inventor-project-vce": 0,
  "replisp-another-new-language": 1,
};

export function postArt(id: string) {
  return prints[art[id] ?? Math.abs(strHash(id)) % prints.length];
}
