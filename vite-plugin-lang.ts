import ts from "typescript";
import type { Plugin } from "vite";

// Keep in step with LANGS in src/i18n.ts.
export const LANGS = ["en", "es"] as const;
export type Lang = (typeof LANGS)[number];

/**
 * One JavaScript bundle per language. The source keeps both languages side by side in
 * `localized({ en, es })` (so a missing translation fails the typecheck), but a page load only ever
 * shows one: switching language is a real navigation. So each language's build drops the other
 * language's half of every `localized` call, and its pages load only their own text. The
 * prerender (./vite-plugin-prerender.ts) runs the second build and points each page at its bundle.
 *
 * Only builds are rewritten: the dev server and the tests run the source as it is, both languages.
 */
export const langText = (keep: Lang): Plugin => ({
  name: "lang-text",
  enforce: "pre",
  apply: "build",
  transform(code, id) {
    if (!/\/src\/.*\.tsx?$/.test(id) || !code.includes("localized(")) return null;
    const source = ts.createSourceFile(id, code, ts.ScriptTarget.Latest, true, id.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const cuts: [start: number, end: number][] = [];
    const visit = (node: ts.Node) => {
      const [text] = ts.isCallExpression(node) ? node.arguments : [];
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === "localized" &&
        text &&
        ts.isObjectLiteralExpression(text)
      ) {
        for (const property of text.properties) {
          const name = property.name && ts.isIdentifier(property.name) ? property.name.text : null;
          if (ts.isPropertyAssignment(property) && name !== keep && (LANGS as readonly string[]).includes(name ?? "")) {
            cuts.push([property.initializer.getStart(source), property.initializer.getEnd()]);
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    if (cuts.length === 0) return null;
    // Last first, so earlier positions stay valid. The other language becomes a placeholder this page load never reads.
    let out = code;
    for (const [start, end] of cuts.sort((a, b) => b[0] - a[0])) out = `${out.slice(0, start)}undefined as never${out.slice(end)}`;
    return { code: out, map: null };
  },
});
