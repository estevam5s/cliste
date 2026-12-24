"use client";

import { useEffect } from "react";

// Registra 1 visita por sessão (analytics geográfico do painel admin).
export function VisitorTracker() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("cliste-tracked")) return;
      sessionStorage.setItem("cliste-tracked", "1");
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referrer: document.referrer || "", path: location.pathname }),
        keepalive: true,
      }).catch(() => {});
    } catch { /* ignore */ }
  }, []);
  return null;
}
