"""Plan the dashboard and wallet-browser upgrade before changing a staged copy."""
from pathlib import Path
import hashlib
import re
import sys

repo = Path(__file__).resolve().parents[1]
known = {'app/dashboard/page.tsx': ['a04792c11fed098989419dc84af80686b6afa8fcaa64795c1fccea1562a3ab32',
                            '40c7bf4b9871732588e10d317f873b4c60847b4a3ec0a5412f84ab7f71565064'],
 'app/user/page.tsx': ['4822e59046a9328fcfcaeba23a3ea3dae36eb5f10668cd2a5fe9cc09128055ea',
                       'b4200c0d636b5f962dba1a4ac3e7469d33042ae6163d85a61f0b1e3cd137e0cf'],
 'components/layout/app-shell.tsx': ['f2154a8cf2a5f6a79931c78e155acc3de860ac1331db7df03716394ba7943866',
                                     '9284bdbb8f841b0256d37bdf655ee0ea7850ab9bff75080a91e85fc0f0a89847'],
 'components/layout/navbar.tsx': ['1e83f4797b640729ccfd5c538e25372ab21c02418913bcefe47082840271eb8c',
                                  '9b48d667ccbd143c48e5d24c4af5a2b71c5b9ea7e4d1bfde5606e68b87b5a7fd'],
 'components/layout/sidebar.tsx': ['73c3756724aca37340f6e6fc3535d534b22e9a8ee2fe35f964d8f4cfb8c59d2b',
                                   '960c81dd5c52c16cac67d9b7826a103501c938a4abae95fbf24b948d66b9990c']}
known["components/layout/navbar.tsx"].extend([
    "ceb1b6d9f517673e9ca63c9de3cd04ca981cbe44aa89c19d15ad5a9502e1e0c3",
    "1a44f89ed1f23ce32352524e96cc4ddc81f8ec245a225d1ee8a5225f08371d0c",
])


# Only replace the supported Black and V8 dashboard sources. Include the
# three chart and card variants used by the earlier Aurora panel.
digital = {
    "app/panel-black.css": [
        "7ecbbd5defe1ce887ff0a5ffffeeed1eb24fc91805d8feacd912bd8cc5532724",
        "d1d816594df172aa022d6bd80e50c96b2a7778bf9c164f0a0be8527900a155cc",
    ],
    "app/pulse/page.tsx": [
        "8ce751a4bfe460c1894c0adef6fa6db8e3744144c348edf950b1bd549d588ca6",
    ],
    "components/charts/round-history-charts.tsx": [
        "5e58b66a9bfb463e04576e3cec98fa6d00856891c317c8eef40aea82adfaa58f",
        "966ed56218b0c551284f627ab958aebf5e051acacc27f76e49fc43f8d85271c7",
    ],
    "components/dashboard/network-growth-chart.tsx": [
        "032b30a90b7539f501d2b1ecd8d1520ed1b2d277705845474fb30396765889f8",
        "04e3b7fa00ddaf9e915201fa1b933a1683f33afa0b2a7d124ee167467e757f7a",
        "a44a38c178500104347512a43c0f64544dc4b7cbec9e5e0f40409a6233089a95",
    ],
    "components/dashboard/panel-intro.tsx": [
        "f104366efae069cc70d38f321e7a924ea741525df2594d9e8a35edbdd40503ed",
    ],
    "components/dashboard/round-overview-cards.tsx": [
        "a31ebd38196d9a5ee3289cec54ce515bf3365492a8d37c9b0bcd99fefcfab821",
    ],
    "components/genealogy/referral-growth-chart.tsx": [
        "5b5461fcbd0fff06226ed2b9f93d1a0be384f75260bfe1629a655b8352ef6774",
        "a103aa3bfdfc9dd52684ee81ac1265d3c95bf03e6fb3bb5f19bf7d9c2eb6ab07",
    ],
    "components/landing/BlackLanding.tsx": [
        "a270799f42c7aac9f7546b2301fbdc13fae62a8b7817abbd39b1c01ea77643b3",
    ],
    "components/landing/network-metrics.tsx": [],
    "components/pulse/pulse-stat.tsx": [
        "083d94b0c822c05b715d7ec01f059936413ac3993d6c02bd110a5ad186a4a2c9",
    ],
    "components/shared/growth-dot.tsx": [],
    "components/shared/growth-mark.tsx": [],
    "components/shared/price-ticker.tsx": [
        "154a382b08d6ebe739d7d924e33a78a878f069d454301e79bcd3295ba86f5aac",
    ],
    "components/shared/stat-card.tsx": [
        "69987ec98d3bd21aec8b7574ae03659207f576fb188585e0d9795d7ffb572c3c",
        "a1c59f6ccee9a94754fe6181425c8990cf220257bb1a5d50333dcf1690154ed2",
    ],
    "components/user/user-dashboard-cards.tsx": [
        "cc612aa7473b9ac6cf4b0fb00dd349a0faf5ecc5f912090af8fd4c84178c9fae",
    ],
    "hooks/useLatestRoundWindow.ts": [
        "311e99f0df35b8d54da9ac03d3fcea0e611f2f89d98d2c755785fd177eb04cd1",
    ],
    "hooks/useRoundComparison.ts": [],
    "hooks/useRoundsHistory.ts": [
        "2515d638918dd5104732e606fc806e454bc94e682abab9ce817ebb402dcb8c46",
        "72a0dca216035e053134ebfe932efa4048c52303c695b2c3988483f07ad46734",
    ],
    "lib/growth.ts": [],
}
optional = {"app/panel-black.css", "components/dashboard/panel-intro.tsx", "components/landing/BlackLanding.tsx"}
card_source = "components/shared/stat-card.tsx"
isolated_card = "components/shared/scn-digital-stat-card.tsx"
growth_views = {
    "components/dashboard/round-overview-cards.tsx",
    "components/user/user-dashboard-cards.tsx",
}


def stop(name):
    raise SystemExit(f"Unrecognized panel source at {name}. No activation.")


def local_file(base, name):
    path = base / name
    if path.is_symlink() or path.resolve() != path or not path.parent.is_dir():
        stop(name)
    if path.exists() and not path.is_file():
        stop(name)
    return path


def use_isolated_card(base):
    # A previous in-place theme update can leave Aurora styling and V8 hint
    # wrapping in the same component. Do not overwrite locally edited cards.
    path = local_file(base, card_source)
    if not path.is_file():
        stop(card_source)
    current = path.read_bytes()
    if current == (repo / card_source).read_bytes() or hashlib.sha256(current).hexdigest() in digital[card_source]:
        return False
    # The existing general dashboard must still have its own StatCard.
    if not re.search(rb"\bexport\s+(?:function|const)\s+StatCard\b", current):
        stop(card_source)
    for suffix in (".ts", ".js", ".jsx", ""):
        conflict = (base / isolated_card).with_suffix(suffix)
        if conflict.is_symlink() or conflict.exists():
            stop(str(conflict.relative_to(base)))
    return True


def digital_updates(base, updates):
    isolated = use_isolated_card(base)
    if isolated:
        print("Keeping the installed StatCard. Using a separate card for round and account gains.")
    for name, fingerprints in digital.items():
        data = (repo / name).read_bytes()
        if isolated and name == card_source:
            # Only the checksum-verified release component goes into this new
            # module. Never replace a different file already at that location.
            name, fingerprints = isolated_card, ()
        elif isolated and name in growth_views:
            old = b'from "@/components/shared/stat-card"'
            if data.count(old) != 1:
                stop(name)
            # A staged retry may have the original verified view already.
            fingerprints = (*fingerprints, hashlib.sha256(data).hexdigest())
            data = data.replace(old, b'from "@/components/shared/scn-digital-stat-card"')
        path = local_file(base, name)
        if path.exists():
            current = path.read_bytes()
            if current == data:
                continue
            digest = hashlib.sha256(current).hexdigest()
            if digest not in fingerprints:
                stop(f"{name} (SHA-256 {digest})")
        elif fingerprints and name not in optional:
            stop(name)
        updates[path] = data


def transform(name, src):
    if name == "app/layout.tsx":
        if 'id="scn-startup"' not in src:
            start = src.find("        {/*\n          Some wallet")
            end = src.find("        <RegisterServiceWorker")
            if start == -1 or end <= start or 'id="crash-diagnostic"' not in src[start:end]:
                stop(name)
            current = (repo / name).read_text()
            src = (src[:start] + current[current.index("        {/* A failing optional wallet"):current.index("        <RegisterServiceWorker")] + src[end:])
        s = src.replace('import "./aurora-panel.css";', 'import "./panel-black.css";')
        for color in ("#080b14", "#070807"):
            s = s.replace(f'prefers-color-scheme: dark)", color: "{color}"', 'prefers-color-scheme: dark)", color: "#000000"')
        if './panel-black.css' not in s:
            s = s.replace('import "./globals.css";', 'import "./globals.css";\nimport "./panel-black.css";', 1)
        if s.count('./panel-black.css') != 1 or './aurora-panel.css' in s:
            stop(name)
        return s
    if name == "app/providers.tsx":
        # Persist an explicit choice without reusing the default of the older light theme.
        s = re.sub(r'<ThemeProvider attribute="class" defaultTheme="(?:light|dark)" enableSystem(?:=\{false\})?(?: storageKey="[^"]+")? disableTransitionOnChange>',
                   '<ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey="scn-black-v2" disableTransitionOnChange>', src)
        s = s.replace('defaultTheme="light"', 'defaultTheme="dark"')
        s = s.replace('const isDark = mounted && resolvedTheme === "dark";', 'const isDark = !mounted || resolvedTheme === "dark";')
        # Match the server's dark first paint without a state update in a mount effect.
        before = 'const [mounted, setMounted] = React.useState(false);\n  React.useEffect(() => setMounted(true), []);'
        after = 'const mounted = React.useSyncExternalStore(noThemeSubscription, () => true, () => false);'
        if before in s and 'function RainbowKitWithTheme' in s:
            s = s.replace(before, after, 1)
            s = s.replace('function RainbowKitWithTheme', 'const noThemeSubscription = () => () => undefined;\n\nfunction RainbowKitWithTheme', 1)
        for mode, color, fg in [('dark', '#f5f5f5', '#080808'), ('light', '#111111', '#ffffff')]:
            s = re.sub(mode + r'Theme\(\{ accentColor: "[^"]+", (?:accentColorForeground: "[^"]+", )?',
                       mode + 'Theme({ accentColor: "' + color + '", accentColorForeground: "' + fg + '", ', s)
        if 'storageKey="scn-black-v2"' not in s or 'accentColorForeground' not in s:
            stop(name)
        out = (repo / name).read_text()
        if signature(s) != "f578f00d51e72cbad2848a4c75c5c914b55bb675ea8b25f00dffb800613c438b" and s != out:
            stop(name)
        return out
    if name in ('app/dashboard/page.tsx','app/user/page.tsx') and 'aurora-dashboard-intro' in src:
        # Keep additional widgets and business logic on existing workspace pages.
        return src.replace('aurora-dashboard-intro', 'panel-intro').replace('AuroraDashboardHero','PanelHero').replace('AuroraQuickActions','PanelShortcuts')
    if name in ("app/user/page.tsx", "app/dashboard/page.tsx") and "@/components/dashboard/panel-intro" in src and "<PanelHero" in src:
        return src
    out = (repo / name).read_text()
    if name == 'components/layout/navbar.tsx' and 'WalletConnectControl' in src:
        out = out.replace('import { ConnectButton } from "@rainbow-me/rainbowkit";',
                          'import { WalletConnectControl } from "@/components/shared/wallet-connect-control";')
        out = out.replace('<ConnectButton', '<WalletConnectControl')
    if signature(src) not in known[name] and src != out:
        stop(name)
    return out



def signature(src):
    return hashlib.sha256("".join(src.split()).encode()).hexdigest()


def browser_updates(base, updates):
    # Only replace known infrastructure versions. Preserve the installed
    # network endpoints, contract definitions and original account actions.
    expected = {
        "lib/wagmi.ts": ["690f25e79eeadbf58970c4c55ed1a017377eccbeef68ed5fc6cd70b0054abac3", "5d25ba6019dbb2221e1d5a9e9bb52272049e4a876b1e218abc19805dcde661f2"],
        "components/layout/page-transition.tsx": ["a8f876447a60082a73abd2b9e39e35a8eb19971c29f94097c3184ba36c0c617b"],
        "components/pwa/register-service-worker.tsx": ["2c520030c01a8641b12dc2c1bdd45a2ad70a7fedab556344e5ca860b8a2bc4d3"],
    }
    for name in (*expected, "lib/wallet-browser.ts", "components/shared/native-wallet.tsx"):
        path = base / name
        if path.is_symlink() or path.resolve() != path or not path.parent.is_dir():
            stop(name)
        out = (repo / name).read_text()
        if name in expected:
            if not path.is_file():
                stop(name)
            src = path.read_text()
            if name == "lib/wagmi.ts" and 'appName: "Smart Contract Platform"' in src:
                out = out.replace('appName: "Round Dashboard"', 'appName: "Smart Contract Platform"')
            if signature(src) not in expected[name] and src != out:
                stop(name)
        elif path.exists() and path.read_text() != out:
            stop(name)
        updates[path] = out.encode()

    # Deployments may use either RainbowKit directly or the existing chooser.
    # Wrap the component that is already there, leaving its props intact.
    pages = [
        "app/maintenance/page.tsx", "app/sdx/page.tsx",
        "components/dashboard/wallet-info-card.tsx", "components/shared/connect-wallet-guard.tsx",
        *(f"app/games/backgammon-onchain/{part}/page.tsx" for part in
          ("history", "lobby", "referral", "settings", "shop")),
    ]
    for name in pages:
        path = base / name
        if path.is_symlink() or path.resolve() != path:
            stop(name)
        if not path.is_file():
            continue
        src = path.read_text()
        if 'from "@/components/shared/native-wallet"' in src:
            continue
        token = re.search(r'import \{ (ConnectButton|WalletConnectControl) \} from ', src)
        if not token:
            if re.search(r'<(?:ConnectButton|WalletConnectControl)\b', src):
                stop(name)
            continue
        out, count = re.subn(r'<' + token[1] + r'\b[^<>]*/>', r'<WalletEntry>\g<0></WalletEntry>', src)
        if count != src.count("<" + token[1]) or count == 0:
            stop(name)
        out = out[:token.start()] + 'import { WalletEntry } from "@/components/shared/native-wallet";\n' + out[token.start():]
        updates[path] = out.encode()


def plan(base):
    updates = {}
    browser_updates(base, updates)
    paths = ['app/layout.tsx', 'app/providers.tsx', *known]
    for name in paths:
        path = base / name
        if not path.is_file() or path.resolve() != path:
            stop(name)
        src = path.read_text()
        result = transform(name, src)
        if result != src:
            updates[path] = result.encode()
    digital_updates(base, updates)
    return updates


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[2] not in ('check', 'stage'):
        raise SystemExit("Use the install-black.sh entry point.")
    changes = plan(Path(sys.argv[1]).resolve())
    if sys.argv[2] == 'stage':
        for name, data in changes.items():
            name.write_bytes(data)
