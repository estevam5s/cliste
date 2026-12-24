"use client";

import { useEffect, useRef, useState } from "react";
import Globe from "react-globe.gl";

export type Point = { country: string; code: string; lat: number; lon: number; n: number };

// Carregado só no navegador (WebGL). As texturas ficam em /public/globe.
export default function GlobeInner({ points, width, height }: { points: Point[]; width: number; height: number }) {
  const globeRef = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const max = Math.max(1, ...points.map((p) => p.n));

  useEffect(() => {
    const g = globeRef.current;
    if (!ready || !g) return;
    g.controls().autoRotate = true;
    g.controls().autoRotateSpeed = 0.6;
    g.controls().enableZoom = false;
    const top = [...points].sort((a, b) => b.n - a.n)[0];
    if (top) g.pointOfView({ lat: top.lat, lng: top.lon, altitude: 2.2 }, 1000);
  }, [points, ready]);

  return (
    <Globe
      ref={globeRef}
      width={width}
      height={height}
      backgroundColor="rgba(0,0,0,0)"
      globeImageUrl="/globe/earth-night.jpg"
      bumpImageUrl="/globe/earth-topology.png"
      onGlobeReady={() => requestAnimationFrame(() => setReady(true))}
      atmosphereColor="#cbd5e1"
      atmosphereAltitude={0.18}
      pointsData={points}
      pointLat="lat"
      pointLng="lon"
      pointColor={() => "#4ade80"}
      pointAltitude={(d: any) => 0.04 + (d.n / max) * 0.5}
      pointRadius={(d: any) => 0.35 + (d.n / max) * 0.7}
      pointLabel={(d: any) => `${d.country}: ${d.n} acesso(s)`}
    />
  );
}
