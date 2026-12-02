"use client";
import { useEffect, useRef, useState } from "react";
import type { Map as MLMap } from "maplibre-gl";
import { Navigation, RotateCcw, MapPin } from "lucide-react";

const STYLE = process.env.NEXT_PUBLIC_MAP_STYLE || "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

type Props = { lat: number; lng: number; venue: string; address: string | null; directionsUrl: string };

/**
 * Cinematic venue map: starts as a globe, flies down to the exact venue when it
 * scrolls into view, then tilts into 3D. Fully interactive (pan, zoom, rotate).
 */
export function EventMap({ lat, lng, venue, address, directionsUrl }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  const fly = () => {
    const m = map.current;
    if (!m) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    m.jumpTo({ center: [lng, lat - 20], zoom: 1.4, pitch: 0, bearing: 0 });
    m.flyTo({ center: [lng, lat], zoom: 16.2, pitch: 58, bearing: -28, duration: reduce ? 0 : 6500, curve: 1.6, essential: true });
  };

  useEffect(() => {
    let disposed = false;
    let io: IntersectionObserver | null = null;
    (async () => {
      try {
        const ml = (await import("maplibre-gl")).default;
        if (disposed || !el.current) return;
        const m = new ml.Map({
          container: el.current,
          style: STYLE,
          center: [lng, lat - 20],
          zoom: 1.4,
          attributionControl: { compact: true },
          cooperativeGestures: true,
        });
        map.current = m;
        m.addControl(new ml.NavigationControl({ visualizePitch: true }), "top-right");
        m.on("error", (e) => {
          if (!m.isStyleLoaded() && String(e.error?.message ?? "").match(/style|fetch|Failed/i)) setFailed(true);
        });
        m.on("style.load", () => {
          try { m.setProjection({ type: "globe" }); } catch {}
          try {
            const src = Object.keys(m.getStyle().sources).find((s) => s === "carto" || s === "openmaptiles");
            if (src && !m.getLayer("gdg-buildings")) {
              m.addLayer({
                id: "gdg-buildings", type: "fill-extrusion", source: src, "source-layer": "building", minzoom: 14,
                paint: {
                  "fill-extrusion-color": "#1b2230",
                  "fill-extrusion-height": ["coalesce", ["get", "render_height"], 12],
                  "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
                  "fill-extrusion-opacity": 0.85,
                },
              });
            }
          } catch {}
          setReady(true);
        });

        // glowing marker with signal rings
        const node = document.createElement("div");
        node.className = "relative size-0";
        node.innerHTML = `
          <span class="absolute -left-12 -top-12 size-24 rounded-full bg-[#4285F4]/30 animate-pulse-ring"></span>
          <span class="absolute -left-12 -top-12 size-24 rounded-full bg-[#4285F4]/30 animate-pulse-ring" style="animation-delay:1.2s"></span>
          <span class="absolute -left-3 -top-3 size-6 rounded-full border-2 border-white bg-[#4285F4] shadow-[0_0_30px_#4285F4]"></span>`;
        node.setAttribute("aria-label", venue);
        new ml.Marker({ element: node }).setLngLat([lng, lat]).addTo(m);

        io = new IntersectionObserver(([e]) => {
          if (e.isIntersecting) {
            const go = () => fly();
            if (m.isStyleLoaded()) go();
            else m.once("idle", go);
            io?.disconnect();
          }
        }, { threshold: 0.4 });
        io.observe(el.current);
      } catch {
        setFailed(true);
      }
    })();
    return () => {
      disposed = true;
      io?.disconnect();
      map.current?.remove();
      map.current = null;
    };
  }, [lat, lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative h-[460px] overflow-hidden rounded-[28px] border hairline bg-panel md:h-[560px]">
      {!failed && <div ref={el} className="absolute inset-0" aria-label={`Map of ${venue}`} role="region" />}
      {(failed || !ready) && (
        <div className="grid-bg absolute inset-0 flex items-center justify-center">
          {failed ? (
            <p className="max-w-xs text-center text-sm text-muted">Interactive map unavailable. Use the directions button to open the venue in Google Maps.</p>
          ) : (
            <span className="font-mono text-xs text-muted">acquiring signal…</span>
          )}
        </div>
      )}
      <div className="glass absolute bottom-4 left-4 right-4 flex flex-col gap-4 rounded-2xl p-5 sm:right-auto sm:max-w-sm">
        <div className="flex gap-3">
          <MapPin className="mt-1 shrink-0 text-g-blue" size={18} />
          <div>
            <p className="font-semibold">{venue}</p>
            {address && <p className="text-sm text-muted">{address}</p>}
            <p className="mt-1 font-mono text-[0.65rem] text-dim">{lat.toFixed(5)}, {lng.toFixed(5)}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <a href={directionsUrl} target="_blank" rel="noopener" className="btn btn-primary !h-10 !px-4 text-sm"><Navigation size={15} /> Directions</a>
          {!failed && <button onClick={fly} className="btn btn-ghost !h-10 !px-4 text-sm"><RotateCcw size={15} /> Replay</button>}
        </div>
      </div>
    </div>
  );
}
