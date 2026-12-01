const assert = require("node:assert/strict");
const { test } = require("node:test");
const { addSyndxSection, containsAuroraImport } = require("../scripts/add-syndx-to-home.cjs");

const landing = [
  '"use client";',
  'import Link from "next/link";',
  "export default function Landing() {",
  "  return (",
  '    <div className="current-design">',
  '      <header><nav><Link href="/dashboard">Dashboard</Link></nav></header>',
  "      {/* Current homepage hero */}",
  '      <section id="hero"><h1>Current hero</h1></section>',
  '      <section id="ecosystem">Current modules</section>',
  "    </div>",
  "  );",
  "}",
  "",
].join("\n");

test("the recovery adds Syndx after the current hero and preserves every existing line", () => {
  const patched = addSyndxSection(landing);
  const addedImport = 'import { SyndxLandingSection } from "@/components/landing/syndx-section";\n';
  const addedSection = "\n      <SyndxLandingSection />";
  assert.equal(patched.replace(addedImport, "").replace(addedSection, ""), landing);
  assert.ok(patched.indexOf(addedSection) > patched.indexOf("Current hero"));
  assert.ok(patched.indexOf(addedSection) < patched.indexOf("Current modules"));
  assert.equal(addSyndxSection(patched), patched);
});

test("a homepage with a single header and no section hero still exposes the token section", () => {
  const current = landing.replace('<section id="hero"><h1>Current hero</h1></section>', '<main><h1>Current hero</h1></main>');
  const patched = addSyndxSection(current);
  assert.match(patched, /<\/header>\n\s*<SyndxLandingSection \/>/);
  assert.match(patched, /<main><h1>Current hero<\/h1><\/main>/);
});

test("ambiguous headers or a colliding anchor stop the staged merge", () => {
  assert.throws(() => addSyndxSection(landing.replace("</header>", "</header><header>Another header</header>")), /unique homepage header/);
  assert.throws(() => addSyndxSection(landing.replace('id="ecosystem"', 'id="token"')), /already uses the Token section anchor/);
});

test("the Aurora wrapper targets the inside of its main hero and adds the menu link", () => {
  const wrapper = 'import { AuroraLanding } from "@/components/landing/aurora-landing"; export default () => <AuroraLanding />;';
  assert.equal(containsAuroraImport(wrapper), true);
  assert.equal(containsAuroraImport(landing), false);
  const current = landing
    .replace("  return (", '  const nav = [{ title: copy.nav.ecosystem, href: "#ecosystem" },];\n  return (')
    .replace('<section id="hero"><h1>Current hero</h1></section>', '<main><section id="hero"><h1>Current hero</h1></section></main>');
  const patched = addSyndxSection(current, true);
  assert.match(patched, /<\/section>\n\s*<SyndxLandingSection \/><\/main>/);
  assert.match(patched, /t\("landing.nav.token"\), href: "#token"/);
  assert.equal(addSyndxSection(patched, true), patched);
});
