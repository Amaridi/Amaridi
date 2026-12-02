"use client";
import { useEffect, useState } from "react";
import type { Venue } from "@/lib/events/venues";

/** Lightweight 2D fallback (no WebGL): equirectangular dot map with the same real venues. */
export function FlatMap({ venues, selected, onSelect }: { venues: Venue[]; selected: string | null; onSelect: (id: string | null) => void }) {
  const [dots, setDots] = useState<number[]>([]);
  useEffect(() => {
    fetch("/data/land-dots.json").then((r) => r.json()).then(setDots).catch(() => {});
  }, []);
  const x = (lng: number) => ((lng + 180) / 360) * 720;
  const y = (lat: number) => ((90 - lat) / 180) * 360;
  const hub = venues[0];
  return (
    <svg viewBox="0 30 720 300" className="absolute inset-0 size-full" role="img" aria-label="Map of event locations">
      {Array.from({ length: dots.length / 2 }, (_, i) => (
        <circle key={i} cx={x(dots[i * 2 + 1])} cy={y(dots[i * 2])} r={1.1} fill="#5f6368" opacity={0.6} />
      ))}
      {venues.slice(1).map((v) => (
        <path key={`a${v.id}`} d={`M${x(hub.lng)},${y(hub.lat)} Q${(x(hub.lng) + x(v.lng)) / 2},${Math.min(y(hub.lat), y(v.lat)) - 30} ${x(v.lng)},${y(v.lat)}`} fill="none" stroke="#4285F4" strokeOpacity={0.6} strokeWidth={0.8} />
      ))}
      {venues.map((v) => (
        <g key={v.id} onClick={() => onSelect(v.id)} className="cursor-pointer" role="button" tabIndex={0} aria-label={v.name} onKeyDown={(e) => e.key === "Enter" && onSelect(v.id)}>
          <circle cx={x(v.lng)} cy={y(v.lat)} r={selected === v.id ? 6 : 4} fill={v.state === "hub" ? "#fff" : v.state === "past" ? "#FBBC04" : "#4285F4"} opacity={0.25} />
          <circle cx={x(v.lng)} cy={y(v.lat)} r={2} fill={v.state === "hub" ? "#fff" : v.state === "past" ? "#FBBC04" : "#4285F4"} />
        </g>
      ))}
    </svg>
  );
}
