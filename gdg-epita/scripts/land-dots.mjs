// Precomputes a dot-matrix of land points for the 3D globe (run once; output is committed).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { feature } from "topojson-client";
import { geoContains } from "d3-geo";

const topo = JSON.parse(readFileSync("node_modules/world-atlas/land-110m.json", "utf8"));
const land = feature(topo, topo.objects.land);
const out = [];
const STEP = 1.6; // degrees of latitude between rows
for (let lat = -58; lat <= 82; lat += STEP) {
  const circ = Math.cos((lat * Math.PI) / 180);
  const n = Math.max(1, Math.round((360 / STEP) * circ));
  for (let i = 0; i < n; i++) {
    const lng = -180 + (360 / n) * i;
    if (geoContains(land, [lng, lat])) out.push(+lat.toFixed(2), +lng.toFixed(2));
  }
}
mkdirSync("public/data", { recursive: true });
writeFileSync("public/data/land-dots.json", JSON.stringify(out));
console.log(`${out.length / 2} land dots`);
