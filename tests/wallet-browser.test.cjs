const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const source = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");

function load(name, env = {}) {
  const js = ts.transpileModule(source(name), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(js, { exports, ...env });
  return exports;
}

function browser() {
  const map = new Map();
  return {
    navigator: { userAgent: "Mobile" },
    localStorage: {
      getItem: key => map.get(key) ?? null,
      setItem: (key, value) => map.set(key, value),
      removeItem: key => map.delete(key),
    },
  };
}

function config(window, project = "configured") {
  const mocks = {
    "@/lib/wallet-browser": load("lib/wallet-browser.ts", { window }),
    "@/lib/rpcEndpoints": { RPC_ENDPOINTS: {} },
    "@/contracts/addresses": { CHAIN_ID: 56 },
    "wagmi/chains": require("wagmi/chains"),
    "wagmi": {
      createConfig: options => ({ kind: "native", ...options }),
      createStorage: ({ storage }) => storage,
      injected: options => ({ id: "injected", ...options }),
      http: () => ({}),
    },
    "@rainbow-me/rainbowkit": { getDefaultConfig: options => ({ kind: "picker", ...options }) },
  };
  return load("lib/wagmi.ts", {
    require: name => mocks[name],
    process: { env: { NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: project } },
  }).wagmiConfig;
}

test("server rendering does not need a browser or wallet", () => {
  const api = load("lib/wallet-browser.ts");
  assert.equal(api.inSafePal(), false);
  assert.equal(api.hasBrowserWallet(), false);
  assert.equal(config(undefined, "").chains[0].id, 56);
});

test("SafePal selects only the injected connector even with a QR project configured", () => {
  const window = browser();
  assert.equal(config(window).kind, "picker");
  assert.equal(config(window, " ").kind, "native");
  window.isSafePal = true;
  const native = config(window);
  assert.equal(native.kind, "native");
  assert.equal(native.connectors.length, 1);
  assert.equal(native.connectors[0].id, "injected");
  assert.equal(native.connectors[0].shimDisconnect, false);
  delete window.isSafePal;
  window.navigator.userAgent += " SafePal/1";
  assert.equal(config(window).kind, "native");
});

test("a restricted WebView keeps public reads available without persistent storage", () => {
  const window = browser();
  Object.defineProperty(window, "localStorage", { get() { throw Error("blocked"); } });
  const result = config(window);
  assert.equal(result.kind, "native");
  assert.equal(result.storage.getItem("login"), null);
  assert.ok(result.transports[56]);
});

test("delayed injection is detected without asking the wallet for an account", () => {
  const window = browser();
  const api = load("lib/wallet-browser.ts", { window });
  assert.equal(api.hasBrowserWallet(), false);
  let requests = 0;
  window.ethereum = { request() { requests++; } };
  assert.equal(api.hasBrowserWallet(), true);
  assert.equal(requests, 0);
});

test("only a missing chunk during startup can trigger a single reload", () => {
  const snippet = source("app/layout.tsx").match(/id="scn-startup"[^>]*>\s*\{`([\s\S]*?)`\}/);
  assert.ok(snippet);
  const listeners = {};
  let reloads = 0;
  let ready = false;
  vm.runInNewContext(snippet[1], {
    window: { addEventListener: (type, cb) => { listeners[type] = cb; } },
    document: { documentElement: { hasAttribute: () => ready } },
    location: { reload() { reloads++; } },
    sessionStorage: browser().localStorage,
  });
  listeners.unhandledrejection({ reason: Error("optional service offline") });
  assert.equal(reloads, 0);
  const err = Error("Loading chunk 42 failed");
  ready = true;
  listeners.error({ error: err });
  assert.equal(reloads, 0);
  ready = false;
  listeners.error({ error: err });
  listeners.unhandledrejection({ reason: err });
  assert.equal(reloads, 1);
});
