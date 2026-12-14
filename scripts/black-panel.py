"""Plan the presentation-only upgrade before changing a staged copy."""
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
charts = {
    "hsl(244 75% 59%)": "var(--scn-chart-1, #aaaaaa)",
    "hsl(38 92% 50%)": "var(--scn-chart-2, #82828a)",
    "hsl(142 71% 45%)": "var(--scn-chart-3, #249370)",
    "hsl(0 84% 60%)": "var(--scn-chart-4, #ce545d)",
}
chart_files = [
    "components/charts/round-history-charts.tsx",
    "components/dashboard/network-growth-chart.tsx",
    "components/genealogy/referral-growth-chart.tsx",
]


def stop(name):
    raise SystemExit(f"Unrecognized panel source at {name}. No activation.")


def transform(name, src):
    if name == "app/layout.tsx":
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
        return s
    if name in chart_files:
        for old, new in charts.items():
            src = src.replace(old, new)
        return src
    if name in ('app/dashboard/page.tsx','app/user/page.tsx') and 'aurora-dashboard-intro' in src:
        # Keep additional widgets and business logic on existing workspace pages.
        return src.replace('aurora-dashboard-intro', 'panel-intro').replace('AuroraDashboardHero','PanelHero').replace('AuroraQuickActions','PanelShortcuts')
    out = (repo / name).read_text()
    if name == 'components/layout/navbar.tsx' and 'WalletConnectControl' in src:
        out = out.replace('import { ConnectButton } from "@rainbow-me/rainbowkit";',
                          'import { WalletConnectControl } from "@/components/shared/wallet-connect-control";')
        out = out.replace('<ConnectButton', '<WalletConnectControl')
    signature = hashlib.sha256(''.join(src.split()).encode()).hexdigest()
    if signature not in known[name] and src != out:
        stop(name)
    return out


def plan(base):
    updates = {}
    paths = ['app/layout.tsx', 'app/providers.tsx', *chart_files, *known]
    for name in paths:
        path = base / name
        if not path.is_file() or path.resolve() != path:
            stop(name)
        src = path.read_text()
        result = transform(name, src)
        if result != src:
            updates[path] = result.encode()
    for name in ('app/panel-black.css', 'components/dashboard/panel-intro.tsx'):
        path = base / name
        data = (repo / name).read_bytes()
        if path.is_symlink() or path.resolve() != path or (path.exists() and path.read_bytes() != data):
            stop(name)
        updates[path] = data
    return updates


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[2] not in ('check', 'stage'):
        raise SystemExit("Use the install-black.sh entry point.")
    changes = plan(Path(sys.argv[1]).resolve())
    if sys.argv[2] == 'stage':
        for name, data in changes.items():
            name.write_bytes(data)
