// Renders site/assets/og/<lang>.png, the social image for each letter/<lang>.md, with headless Chrome.
// Run after changing a title or subtitle: node scripts/og.mjs [lang...]
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = new URL("../", import.meta.url);
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const rtl = new Set(["ar"]);
const noItalic = new Set(["ar", "bn", "ja", "ko", "zh"]);
const langs = process.argv.slice(2).length ? process.argv.slice(2)
	: readdirSync(new URL("letter/", root)).filter(f => f.endsWith(".md")).map(f => f.slice(0, -".md".length));

const tmp = mkdtempSync(join(tmpdir(), "og-"));
mkdirSync(new URL("site/assets/og/", root), { recursive: true });

for (const lang of langs) {
	const meta = Object.fromEntries(readFileSync(new URL(`letter/${lang}.md`, root), "utf8")
		.split("\n---\n")[0].split("\n").slice(1)
		.map(line => line.match(/^(\w+): (.*)$/)).filter(Boolean)
		.map(([, key, value]) => [key, value.startsWith('"') ? JSON.parse(value) : value]));
	const html = join(tmp, `${lang}.html`);
	writeFileSync(html, `<!doctype html>
<html lang="${lang}"${rtl.has(lang) ? ' dir="rtl"' : ""}>
<meta charset="utf-8">
<style>
html, body { margin: 0; width: 2000px; height: 1050px; background: #f9f9f9; color: #000; }
body { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 23px; text-align: center; font-family: "Iowan Old Style", Charter, Georgia, serif; }
h1 { margin: 0; max-width: 1700px; font-size: 152.13px; line-height: 1.05; font-weight: 400; letter-spacing: -0.033em; text-wrap: balance; }
p { margin: 0; max-width: 1700px; font-size: 67.67px; line-height: 1.2; font-style: ${noItalic.has(lang) ? "normal" : "italic"}; text-wrap: balance; }
:is(:lang(ar), :lang(bn), :lang(ja), :lang(ko), :lang(zh)) h1 { letter-spacing: 0; }
:lang(ja) :is(h1, p) { word-break: auto-phrase; }
:lang(ko) { word-break: keep-all; }
</style>
<h1>${escape(meta.title)}</h1>
<p>${escape(meta.subtitle)}</p>
`);
	const out = new URL(`site/assets/og/${lang}.png`, root).pathname;
	execFileSync(chrome, ["--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
		"--window-size=2000,1050", `--screenshot=${out}`, `file://${html}`], { stdio: "ignore" });
	console.log(`Rendered ${out}`);
}
rmSync(tmp, { recursive: true });

function escape(s) {
	return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
