"use client";

import { useEffect, useState } from "react";
import { currentMinutes } from "@/lib/kitchen";

/** Minutes since midnight, ticking every 30s. -1 until the clock hydrates. */
export function useKitchenClock(): number {
  const [now, setNow] = useState(-1);

  useEffect(() => {
    const tick = () => setNow(currentMinutes());
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return now;
}
