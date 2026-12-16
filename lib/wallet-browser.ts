/** Feature flags only. Wallet identity and authorization come from the connector. */
export function inSafePal(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (/SafePal/i.test(window.navigator.userAgent)) return true;
    return Boolean((window as Window & { isSafePal?: boolean }).isSafePal);
  } catch {
    return false;
  }
}

export function canPersist(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const key = "scn:storage-probe";
    const store = window.localStorage;
    if (store.getItem(key) === null) {
      store.setItem(key, "1");
      store.removeItem(key);
    }
    return true;
  } catch {
    return false;
  }
}

export function hasBrowserWallet(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const provider = (window as Window & { ethereum?: { request?: unknown } }).ethereum;
    return typeof provider?.request === "function";
  } catch {
    return false;
  }
}
