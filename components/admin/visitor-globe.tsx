"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Point } from "./globe-inner";

const GlobeInner = dynamic(() => import("./globe-inner"), { ssr: false, loading: () => <div className="grid h-[420px] place-items-center text-sm text-muted-foreground">Carregando globo...</div> });

export function VisitorGlobe({ points }: { points: Point[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);

  useEffect(() => {
    const measure = () => { if (ref.current) setW(ref.current.clientWidth); };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div ref={ref} className="relative overflow-hidden rounded-[18px] bg-[radial-gradient(ellipse_at_center,#0e1118_0%,#030304_70%)]">
      <GlobeInner points={points} width={w} height={420} />
      {points.length === 0 && <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-xs text-muted-foreground">Sem localização dos visitantes ainda.</p>}
    </div>
  );
}
