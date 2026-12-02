import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = ({ size = 18, ...p }: P) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true, ...p });

export const GithubIcon = (p: P) => (
  <svg {...base(p)}><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg>
);
export const LinkedinIcon = (p: P) => (
  <svg {...base(p)}><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"/></svg>
);
export const InstagramIcon = (p: P) => (
  <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth={1.8}><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor"/></svg>
);
export const XIcon = (p: P) => (
  <svg {...base(p)}><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z"/></svg>
);
export const DiscordIcon = (p: P) => (
  <svg {...base(p)}><path d="M20.32 4.37A19.8 19.8 0 0 0 15.43 2.9a13.7 13.7 0 0 0-.63 1.28 18.4 18.4 0 0 0-5.6 0 13 13 0 0 0-.63-1.28 19.7 19.7 0 0 0-4.9 1.48C.53 9.05-.32 13.6.1 18.1a19.9 19.9 0 0 0 6 3.03c.49-.66.92-1.36 1.29-2.1a12.9 12.9 0 0 1-2.03-.97l.5-.38a14.2 14.2 0 0 0 12.27 0l.5.38c-.65.38-1.33.71-2.04.97.37.74.8 1.44 1.29 2.1a19.8 19.8 0 0 0 6-3.03c.5-5.2-.84-9.72-3.56-13.73ZM8.02 15.33c-1.18 0-2.16-1.09-2.16-2.42s.96-2.42 2.16-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.33-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.16-1.09-2.16-2.42s.96-2.42 2.16-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.33-.95 2.42-2.16 2.42Z"/></svg>
);
export const YoutubeIcon = (p: P) => (
  <svg {...base(p)}><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>
);

/** Stylized GDG bracket mark: four rounded bars forming "< >". */
export function GdgMark({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <svg className={className} width={size} height={size / 2} viewBox="0 0 120 60" aria-hidden>
      <g strokeLinecap="round" strokeWidth={11} fill="none">
        <line x1="14" y1="30" x2="42" y2="10" stroke="#EA4335" />
        <line x1="14" y1="30" x2="42" y2="50" stroke="#4285F4" />
        <line x1="106" y1="30" x2="78" y2="10" stroke="#FBBC04" />
        <line x1="106" y1="30" x2="78" y2="50" stroke="#34A853" />
      </g>
    </svg>
  );
}

export function SocialIcon({ kind, size }: { kind: string; size?: number }) {
  switch (kind) {
    case "github": return <GithubIcon size={size} />;
    case "linkedin": return <LinkedinIcon size={size} />;
    case "instagram": return <InstagramIcon size={size} />;
    case "x": case "twitter": return <XIcon size={size} />;
    case "discord": return <DiscordIcon size={size} />;
    case "youtube": return <YoutubeIcon size={size} />;
    default: return <GdgMark size={(size ?? 18) * 1.2} />;
  }
}
