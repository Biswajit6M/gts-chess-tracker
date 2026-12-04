#!/usr/bin/env node
// Renders a post card (.dc.html artboard from the Design canvas) to a 1080×1080 (or its $preview size) PNG
// for Instagram (use a .jpg output: Instagram only accepts JPEG). {{holes}} are filled with the card's data-props defaults.
// Usage: node tools/card-png.js <card.dc.html> <out.png>
const fs = require("fs");
const { chromium } = require("playwright");

(async () => {
  const [src, out] = process.argv.slice(2);
  if (!src || !out) { console.error("usage: node tools/card-png.js <card.dc.html> <out.png>"); process.exit(1); }
  let html = fs.readFileSync(src, "utf8");
  const m = html.match(/data-props='([^']*)'/);
  const props = m ? JSON.parse(m[1]) : {};
  const w = (props.$preview && props.$preview.width) || 1080, h = (props.$preview && props.$preview.height) || 1080;
  html = html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k) => {
    if (!props[k] || props[k].default === undefined) throw new Error("No default for {{" + k + "}}");
    return String(props[k].default).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  });
  html = html.replace('<script src="./support.js"></script>', "").replace(/<script type="text\/x-dc"[\s\S]*?<\/script>/, "");
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.setContent(html, { waitUntil: "load" });
  await p.addStyleTag({ content: "helmet{display:none} x-dc{display:block} body{margin:0}" });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot({ path: out, ...(/\.jpe?g$/i.test(out) ? { type: "jpeg", quality: 92 } : {}), clip: { x: 0, y: 0, width: w, height: h } });
  await b.close();
  if (errs.length) { console.error("page errors:", errs); process.exit(2); }
  console.log(`${out} ${w}x${h}`);
})();
