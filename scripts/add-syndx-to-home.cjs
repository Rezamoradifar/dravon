const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const component = "SyndxLandingSection";
const modulePath = "@/components/landing/syndx-section";

function parse(source) {
  const page = ts.createSourceFile("app/page.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  if (page.parseDiagnostics.length) throw new Error("The current homepage has invalid TSX.");
  return page;
}

function jsxTag(node, tag) {
  if (ts.isJsxElement(node)) return node.openingElement.tagName.getText() === tag;
  return ts.isJsxSelfClosingElement(node) && node.tagName.getText() === tag;
}

function hasHeading(node) {
  if (jsxTag(node, "h1")) return true;
  return ts.forEachChild(node, child => hasHeading(child) || undefined) === true;
}

function containsAuroraImport(source) {
  return parse(source).statements.some(statement =>
    ts.isImportDeclaration(statement) &&
    ts.isStringLiteral(statement.moduleSpecifier) &&
    statement.moduleSpecifier.text === "@/components/landing/aurora-landing",
  );
}

function addSyndxSection(source, aurora = false) {
  const page = parse(source);
  const headers = [];
  let installed = false;
  let tokenAnchorUsed = false;

  function visit(node) {
    if (ts.isJsxElement(node) && jsxTag(node, "header")) headers.push(node);
    if (jsxTag(node, component)) installed = true;
    if (ts.isJsxAttribute(node) && node.name.getText() === "id" &&
        node.initializer && ts.isStringLiteral(node.initializer) && node.initializer.text === "token") {
      tokenAnchorUsed = true;
    }
    ts.forEachChild(node, visit);
  }
  visit(page);

  if (installed) return source;
  if (tokenAnchorUsed) throw new Error("The current homepage already uses the Token section anchor.");

  const firstImport = page.statements.find(ts.isImportDeclaration);
  const [header] = headers;
  if (!firstImport || headers.length !== 1 || !(ts.isJsxElement(header.parent) || ts.isJsxFragment(header.parent))) {
    throw new Error("Could not locate a unique homepage header without replacing the existing layout.");
  }

  const children = [...header.parent.children];
  const following = children.slice(children.indexOf(header) + 1);
  const main = following.find(child => ts.isJsxElement(child) && jsxTag(child, "main"));
  const regions = main ? main.children : following;
  const hero = regions.find(child => jsxTag(child, "section") && hasHeading(child));
  const position = (hero ?? header).end;
  const importPosition = firstImport.getStart(page);
  const lineEnding = source.includes("\r\n") ? "\r\n" : "\n";
  let updated = source.slice(0, importPosition) +
    'import { ' + component + ' } from "' + modulePath + '";' + lineEnding +
    source.slice(importPosition, position) + lineEnding + "      <" + component + " />" + source.slice(position);

  if (aurora) {
    const ecosystemLink = '{ title: copy.nav.ecosystem, href: "#ecosystem" },';
    updated = updated.replace(
      ecosystemLink,
      ecosystemLink + lineEnding + '    { title: t("landing.nav.token"), href: "#token" },',
    );
  }
  parse(updated);
  return updated;
}

if (require.main === module) {
  const file = process.argv[2];
  if (!file) throw new Error("Supply the homepage file to update.");
  const page = fs.readFileSync(file, "utf8");
  const aurora = containsAuroraImport(page);
  const target = aurora ? path.join(path.dirname(file), "../components/landing/aurora-landing.tsx") : file;
  const source = aurora ? fs.readFileSync(target, "utf8") : page;
  const updated = addSyndxSection(source, aurora);
  if (updated !== source) fs.writeFileSync(target, updated);
  console.log(target);
}

module.exports = { addSyndxSection, containsAuroraImport };
