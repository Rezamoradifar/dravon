"use client";

import * as React from "react";
import { inSafePal } from "@/lib/wallet-browser";

/** Registers public/sw.js - required (along with the manifest) for Chrome/
 * Android to consider the site installable and fire `beforeinstallprompt`. */
export function RegisterServiceWorker() {
  React.useEffect(() => {
    if (inSafePal()) return;
    try {
      void navigator.serviceWorker?.register?.("/sw.js").catch(() => {});
    } catch {
      // Registration is optional in embedded browsers.
    }
  }, []);
  return null;
}
