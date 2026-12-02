"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";

export type GlobePoint = { id: string; lat: number; lng: number; label: string; state: "upcoming" | "live" | "past" | "cancelled" | "hub" };

const R = 1;
const STATE_COLOR: Record<GlobePoint["state"], string> = { hub: "#ffffff", upcoming: "#4285F4", live: "#34A853", past: "#FBBC04", cancelled: "#EA4335" };

export function latLngToVec(lat: number, lng: number, r = R) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

/** Rotation (tilt X, spin Y) that brings a lat/lng to face the camera on +Z. */
function facing(lat: number, lng: number) {
  const v = latLngToVec(lat, lng);
  return { x: (lat * Math.PI) / 180, y: -Math.atan2(v.x, v.z) };
}

type Props = {
  points: GlobePoint[];
  arcs: [GlobePoint, GlobePoint][];
  focus: string | null;
  onSelect: (id: string | null) => void;
  initial: { lat: number; lng: number };
};

export default function GlobeScene({ points, arcs, focus, onSelect, initial }: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const api = useRef<{ focus: (id: string | null) => void } | null>(null);

  useEffect(() => {
    const el = mount.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(el.clientWidth, el.clientHeight);
    el.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "pan-y";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, el.clientWidth / el.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 5);

    const tilt = new THREE.Group();
    const spin = new THREE.Group();
    tilt.add(spin);
    scene.add(tilt);

    // ── core sphere (occludes back-facing dots)
    spin.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.995, 64, 64), new THREE.MeshBasicMaterial({ color: "#07090c" })));

    // ── atmosphere (fresnel rim on a back-side shell)
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(R * 1.12, 64, 64),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: `varying vec3 vN; void main(){ float i = pow(0.62 - dot(vN, vec3(0.,0.,1.)), 4.0); gl_FragColor = vec4(0.26,0.52,0.96,1.) * i * 0.9; }`,
      }),
    );
    scene.add(atmo);

    // ── land dot-matrix (precomputed from Natural Earth, see scripts/land-dots.mjs)
    const dotMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uSize: { value: 2.6 * renderer.getPixelRatio() } },
      vertexShader: `uniform float uSize; varying float vFace; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vec3 n = normalize(normalMatrix * position); vFace = n.z; gl_PointSize = uSize * (3.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vFace; void main(){ vec2 c = gl_PointCoord - .5; if (length(c) > .5) discard; float a = smoothstep(-0.1, 0.6, vFace); gl_FragColor = vec4(vec3(0.62,0.66,0.72), a * 0.85); }`,
    });
    let dots: THREE.Points | null = null;
    fetch("/data/land-dots.json")
      .then((r) => r.json())
      .then((arr: number[]) => {
        const pos = new Float32Array((arr.length / 2) * 3);
        for (let i = 0; i < arr.length; i += 2) latLngToVec(arr[i], arr[i + 1], R * 1.002).toArray(pos, (i / 2) * 3);
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        dots = new THREE.Points(g, dotMat);
        spin.add(dots);
      })
      .catch(() => {});

    // ── graticule (equator + tropics) for structure
    for (const lat of [0, 23.4, -23.4]) {
      const pts = Array.from({ length: 129 }, (_, i) => latLngToVec(lat, -180 + (i / 128) * 360, R * 1.003));
      spin.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: lat === 0 ? 0.08 : 0.04 })));
    }

    // ── markers: core dot + pulsing ring, both hit-testable
    const hit: THREE.Object3D[] = [];
    const rings: { m: THREE.Mesh; phase: number }[] = [];
    const ringGeo = new THREE.RingGeometry(0.018, 0.024, 48);
    for (const p of points) {
      const pos = latLngToVec(p.lat, p.lng, R * 1.004);
      const color = new THREE.Color(STATE_COLOR[p.state]);
      const core = new THREE.Mesh(new THREE.CircleGeometry(p.state === "hub" ? 0.016 : 0.012, 24), new THREE.MeshBasicMaterial({ color }));
      core.position.copy(pos);
      core.lookAt(pos.clone().multiplyScalar(2));
      core.userData.id = p.id;
      spin.add(core);
      hit.push(core);
      // vertical light beam
      const beamH = p.state === "hub" ? 0.22 : 0.12;
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.002, 0.002, beamH, 6),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending }),
      );
      beam.position.copy(latLngToVec(p.lat, p.lng, R + beamH / 2));
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize());
      spin.add(beam);
      for (let k = 0; k < 2; k++) {
        const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
        ring.position.copy(pos);
        ring.lookAt(pos.clone().multiplyScalar(2));
        spin.add(ring);
        rings.push({ m: ring, phase: k * 0.5 + Math.random() * 0.2 });
      }
    }

    // ── arcs between real locations (animated travelling pulse)
    const arcObjs: { line: THREE.Line; total: number; offset: number; head: THREE.Mesh; curve: THREE.CubicBezierCurve3 }[] = [];
    for (const [a, b] of arcs) {
      const va = latLngToVec(a.lat, a.lng), vb = latLngToVec(b.lat, b.lng);
      const dist = va.distanceTo(vb);
      const lift = R + Math.min(0.9, 0.15 + dist * 0.45);
      const mid1 = va.clone().lerp(vb, 0.25).normalize().multiplyScalar(lift);
      const mid2 = va.clone().lerp(vb, 0.75).normalize().multiplyScalar(lift);
      const curve = new THREE.CubicBezierCurve3(va, mid1, mid2, vb);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(96));
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: STATE_COLOR[b.state], transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending }));
      spin.add(line);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 12), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
      spin.add(head);
      arcObjs.push({ line, total: 97, offset: Math.random(), head, curve });
    }

    // ── state: orientation, drag, focus transitions
    const start = facing(initial.lat, initial.lng);
    const rot = { x: start.x * 0.6, y: start.y + 0.6, tx: start.x * 0.6, ty: start.y, z: 5, tz: 4.1 };
    let dragging = false, lastX = 0, lastY = 0, vel = 0, idle = 0, downAt = { x: 0, y: 0 };
    let focused: string | null = null;

    api.current = {
      focus(id) {
        focused = id;
        const p = points.find((x) => x.id === id);
        if (p) {
          const f = facing(p.lat, p.lng);
          // shortest path for the spin
          const twoPi = Math.PI * 2;
          let dy = (f.y - rot.y) % twoPi;
          if (dy > Math.PI) dy -= twoPi;
          if (dy < -Math.PI) dy += twoPi;
          rot.ty = rot.y + dy;
          rot.tx = f.x;
          rot.tz = 2.35;
        } else rot.tz = 4.1;
      },
    };

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const onDown = (e: PointerEvent) => {
      dragging = true; lastX = e.clientX; lastY = e.clientY; downAt = { x: e.clientX, y: e.clientY };
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (dragging) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        rot.ty += dx * 0.005; rot.tx = Math.max(-1.1, Math.min(1.1, rot.tx + dy * 0.004));
        vel = dx * 0.005; lastX = e.clientX; lastY = e.clientY; idle = 0;
        return;
      }
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      renderer.domElement.style.cursor = raycaster.intersectObjects(hit).length ? "pointer" : "grab";
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      raycaster.params.Points = { threshold: 0.02 };
      const h = raycaster.intersectObjects(hit)[0];
      onSelect(h ? (h.object.userData.id as string) : null);
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerup", onUp);

    const onResize = () => {
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    let frame = 0, running = false, last = performance.now();
    const clock = new THREE.Clock();
    const loop = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = clock.getElapsedTime();
      idle += dt;
      if (!dragging && !focused && !reduce) {
        if (Math.abs(vel) > 0.0001) { rot.ty += vel; vel *= 0.94; }
        else if (idle > 2) rot.ty += dt * 0.08;
      }
      const k = 1 - Math.pow(0.0025, dt);
      rot.x += (rot.tx - rot.x) * k;
      rot.y += (rot.ty - rot.y) * k;
      rot.z += (rot.tz - rot.z) * k * 0.8;
      tilt.rotation.x = rot.x;
      spin.rotation.y = rot.y;
      camera.position.z = rot.z;
      for (const r of rings) {
        const p = (t * 0.6 + r.phase) % 1;
        r.m.scale.setScalar(1 + p * 3.5);
        (r.m.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.8;
      }
      for (const a of arcObjs) {
        const p = (t * 0.25 + a.offset) % 1;
        a.line.geometry.setDrawRange(0, Math.floor(Math.min(1, p * 1.6) * a.total));
        a.head.position.copy(a.curve.getPoint(Math.min(1, p * 1.6)));
        a.head.visible = p < 0.625;
      }
      renderer.render(scene, camera);
      if (running) frame = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; last = performance.now(); frame = requestAnimationFrame(loop); }
      else if (!e.isIntersecting) { running = false; cancelAnimationFrame(frame); }
    });
    io.observe(el);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerup", onUp);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      el.removeChild(renderer.domElement);
      void dots;
    };
  }, [points, arcs, onSelect, initial]);

  useEffect(() => {
    api.current?.focus(focus);
  }, [focus]);

  return <div ref={mount} className="absolute inset-0 cursor-grab active:cursor-grabbing" />;
}
