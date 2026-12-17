import type { DemoData } from "./types";
import { createSeedData, DATA_VERSION } from "./seed";

export const STORAGE_KEY = "sattva-demo-data";
export const ROLE_STORAGE_KEY = "sattva-active-role";

export function loadDemoData(): DemoData {
  if (typeof window === "undefined") return createSeedData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as DemoData;
    if (parsed.version !== DATA_VERSION) return createSeedData();
    return parsed;
  } catch {
    return createSeedData();
  }
}

export function saveDemoData(data: DemoData) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage can be unavailable (private mode / quota) — demo keeps running in memory.
  }
}

export function clearDemoData() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(ROLE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
