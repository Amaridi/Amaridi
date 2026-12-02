import { ogCard, OG_SIZE } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "GDG on Campus EPITA";

export default function Image() {
  return ogCard({ kicker: "Google Developer Group · Paris", title: "We build what's next.", meta: "Workshops · Talks · Hackathons" });
}
