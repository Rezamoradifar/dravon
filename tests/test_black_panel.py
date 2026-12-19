"""Regression tests for staged upgrades of customized Black dashboards."""
from pathlib import Path
import runpy
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
PANEL = runpy.run_path(str(ROOT / "scripts/black-panel.py"))
CARD = PANEL["card_source"]
ISOLATED = PANEL["isolated_card"]


class CardUpgrade(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name).resolve()
        for name in PANEL["digital"]:
            target = self.base / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes((ROOT / name).read_bytes())
        self.card = self.base / CARD
        self.alternate = self.base / ISOLATED

    def plan(self):
        changes = {}
        PANEL["digital_updates"](self.base, changes)
        return changes

    def test_existing_digital_release_is_unchanged(self):
        self.assertEqual(self.plan(), {})

    def test_local_card_is_preserved_and_only_growth_views_are_redirected(self):
        local = b'export function StatCard() { return <p className="scn-stat-value">Custom</p> }'
        self.card.write_bytes(local)
        changes = self.plan()
        views = {self.base / name for name in PANEL["growth_views"]}
        self.assertEqual(set(changes), views | {self.alternate})
        self.assertFalse(self.alternate.exists())
        self.assertEqual(changes[self.alternate], (ROOT / CARD).read_bytes())
        for view in views:
            self.assertEqual(changes[view], view.read_bytes().replace(
                b'from "@/components/shared/stat-card"', b'from "@/components/shared/scn-digital-stat-card"'))
        for path, data in changes.items():
            path.write_bytes(data)
        self.assertEqual(self.card.read_bytes(), local)
        self.assertEqual(self.plan(), {})

    def test_no_overwrite_of_unrelated_local_changes(self):
        self.card.write_text("export const StatCard = () => null")
        other = self.base / "components/user/user-dashboard-cards.tsx"
        other.write_text("// locally edited")
        with self.assertRaisesRegex(SystemExit, "user-dashboard-cards"):
            self.plan()
        self.assertFalse(self.alternate.exists())
        self.assertEqual(other.read_text(), "// locally edited")

    def test_reject_conflicts_and_symlinks(self):
        self.card.write_text("export const StatCard = () => null")
        for path in (self.alternate, self.alternate.with_suffix(".ts")):
            path.write_text("custom source")
            with self.assertRaisesRegex(SystemExit, "scn-digital-stat-card"):
                self.plan()
            path.unlink()
            path.symlink_to(self.card)
            with self.assertRaisesRegex(SystemExit, "scn-digital-stat-card"):
                self.plan()
            path.unlink()
        self.card.unlink()
        self.card.symlink_to(ROOT / CARD)
        with self.assertRaisesRegex(SystemExit, "stat-card"):
            self.plan()

    def test_reject_missing_or_invalid_card(self):
        self.card.unlink()
        with self.assertRaisesRegex(SystemExit, "stat-card"):
            self.plan()
        self.card.write_text("export function SomethingElse() {}")
        with self.assertRaisesRegex(SystemExit, "stat-card"):
            self.plan()


if __name__ == "__main__":
    unittest.main()
