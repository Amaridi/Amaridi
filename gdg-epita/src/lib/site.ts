/**
 * Static identity of the chapter. Everything here is verifiable public info.
 * Anything organizers may want to change without a deploy lives in the
 * `settings` table (see lib/content.ts) and is editable in /admin.
 */
export const site = {
  name: "GDG on Campus EPITA",
  short: "GDG EPITA",
  tagline: "Build with Google technologies. Together.",
  description:
    "Google Developer Group on Campus EPITA — the student developer community of EPITA Paris. Workshops, talks, hackathons and open-source projects around AI, Cloud, Android, Flutter, Firebase and the Web.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  locale: "en",
  timezone: "Europe/Paris",
  chapterUrl: "https://gdg.community.dev/gdg-on-campus-epita-paris-france/",
  /** EPITA Paris campus — 14-16 rue Voltaire, 94270 Le Kremlin-Bicêtre. */
  campus: {
    name: "EPITA — Paris campus",
    address: "14-16 Rue Voltaire, 94270 Le Kremlin-Bicêtre, France",
    city: "Le Kremlin-Bicêtre",
    country: "France",
    lat: 48.81573,
    lng: 2.36294,
  },
} as const;

export const TECH = [
  { id: "ai", label: "AI & Gemini", color: "#4285F4", keywords: ["gemini", "ai ", " ai", "llm", "agent", "genai", "machine learning", " ml", "vertex", "tensorflow", "keras", "gemma", "intelligence artificielle", "ia "] },
  { id: "cloud", label: "Cloud", color: "#34A853", keywords: ["cloud", "gcp", "kubernetes", "gke", "bigquery", "serverless", "cloud run", "devops"] },
  { id: "web", label: "Web", color: "#FBBC04", keywords: ["web", "javascript", "typescript", "angular", "chrome", "frontend", "pwa", "css"] },
  { id: "android", label: "Android", color: "#3DDC84", keywords: ["android", "kotlin", "jetpack", "compose"] },
  { id: "mobile", label: "Flutter & Mobile", color: "#02569B", keywords: ["flutter", "dart", "mobile", "ios"] },
  { id: "firebase", label: "Firebase", color: "#FFA000", keywords: ["firebase", "firestore"] },
  { id: "security", label: "Security", color: "#EA4335", keywords: ["security", "sécurité", "cyber", "ctf"] },
  { id: "opensource", label: "Open Source", color: "#9AA0A6", keywords: ["open source", "open-source", "github", "git "] },
] as const;

export type TechId = (typeof TECH)[number]["id"];

export const EVENT_TYPES = ["Workshop", "Talk", "Hackathon", "Study Jam", "Networking", "Conference", "Meetup"] as const;
