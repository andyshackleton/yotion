"use client";

import { useEffect, useRef } from "react";

export function DemoVisit() {
  const reported = useRef(false);

  useEffect(() => {
    function reportVisit() {
      if (reported.current || document.visibilityState !== "visible") return;
      reported.current = true;
      const url = window.location.pathname.replace(/\/$/, "") + "/visit";
      void fetch(url, { method: "POST", credentials: "omit", keepalive: true }).catch(() => {});
    }

    reportVisit();
    document.addEventListener("visibilitychange", reportVisit);
    return () => document.removeEventListener("visibilitychange", reportVisit);
  }, []);

  return null;
}
