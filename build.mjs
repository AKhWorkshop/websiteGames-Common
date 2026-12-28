// Makes one site: the shared files here + the site's own files (its public/ wins) → <site>/dist.
// {{NAME}} and friends are filled from the site's site.json; {{LOGO}} is its logo.svg, {{LOGO_DARK}} its logo-dark.svg.
// {{WORD}} / {{WORD_EN}} are word.svg / word-en.svg, or the plain name. BG and CARD are the page and card colours, OLD the ones a site used before.
// "colors" in site.json swaps a colour everywhere, e.g. {"#C9A227": "#2E7D5B"}.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), TEXT = /\.(html|js|mjs|css|svg)$/;
const list = d => existsSync(d) ? readdirSync(d, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(d.length + 1).replaceAll("\\", "/")) : [];
export function build(site) {
  const cfg = JSON.parse(readFileSync(join(site, "site.json"), "utf8")), colors = Object.entries(cfg.colors || {});
  const svg = n => readFileSync(join(site, n + ".svg"), "utf8").trim();
  const word = (n, k) => existsSync(join(site, n + ".svg")) ? svg(n) : cfg[k];   // the name in the header: drawn letters if the site has them
  const words = { ...cfg, LOGO: svg("logo"), LOGO_DARK: svg("logo-dark"), WORD: word("word", "NAME"), WORD_EN: word("word-en", "NAME_EN_HTML") }, map = new Map(colors.map(([a, b]) => [a.slice(1).toLowerCase(), b.slice(1)]));
  const fill = (s, f) => {
    s = s.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => { if (typeof words[k] !== "string") throw Error(`site.json has no ${k} (used in ${f})`); return words[k]; });
    if (map.size) s = s.replace(/(rgba?\(\s*)(\d+)([ ,]+)(\d+)([ ,]+)(\d+)/g, (m, p, r, a, g, b, u) => { const c = map.get([r, g, u].map(x => (+x).toString(16).padStart(2, "0")).join("")); return c ? p + [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)).join(a) : m; });
    return map.size ? s.replace(/(#|0x)([0-9a-f]{6})\b/gi, (m, p, c) => map.has(c.toLowerCase()) ? p + map.get(c.toLowerCase()) : m) : s;
  };
  const from = new Map();
  for (const root of [HERE, site]) for (const part of ["public", "src"]) for (const f of list(join(root, part))) from.set(part + "/" + f, join(root, part, f));
  const out = join(site, "dist"); let n = 0;
  for (const [f, p] of from) {
    let b = readFileSync(p); if (TEXT.test(f)) b = Buffer.from(fill(b.toString("utf8"), f));
    const to = join(out, f); if (existsSync(to) && readFileSync(to).equals(b)) continue;   // unchanged files are left alone
    mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, b); n++;
  }
  for (const f of list(out)) if (!from.has(f)) { rmSync(join(out, f)); n++; }
  console.log(`${cfg.NAME_EN}: ${from.size} files, ${n} changed`);
}
