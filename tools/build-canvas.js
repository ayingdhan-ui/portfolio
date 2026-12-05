#!/usr/bin/env node
// Renders an exported n8n workflow (.json) as an SVG canvas: every node at its saved position, every
// connection drawn, in the site's colours. Only node names, types, positions and connections are read,
// so parameters, credentials and code never reach the image.
//
//   node tools/build-canvas.js <workflow.json> <out.svg> [title]

const fs = require("fs");
const path = require("path");

const [input, output, titleArg] = process.argv.slice(2);
if (!input || !output) {
  console.error("Usage: node tools/build-canvas.js <workflow.json> <out.svg> [title]");
  process.exit(2);
}

const wf = JSON.parse(fs.readFileSync(input, "utf8").replace(/^﻿/, ""));
const nodes = wf.nodes.filter((n) => n.type !== "n8n-nodes-base.stickyNote");
const title = titleArg || wf.name || path.basename(input, ".json");

const NODE = 100;
const PAD = 64;
const TOP = 150; // room for the title
const LABEL = 70; // room for two label lines under a node

const C = {
  bg: "#0C0D0F",
  dot: "#26292D",
  node: "#1C1F22",
  nodeBorder: "#3A3D42",
  edge: "#55595F",
  label: "#D6D3CC",
  title: "#E8E6E1",
  sub: "#8C8980"
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Icons are simple glyphs drawn in a 40x40 box centred on the node.
const ICONS = {
  trigger: { color: "#F5C542", draw: () => '<path d="M23 2 7 23h11l-3 15 18-22H21z" fill="currentColor"/>' },
  webhook: { color: "#F5C542", draw: () => '<path d="M23 2 7 23h11l-3 15 18-22H21z" fill="currentColor"/>' },
  scheduleTrigger: { color: "#F5C542", draw: () => '<circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M20 10v10l7 5" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>' },
  manualTrigger: { color: "#F5C542", draw: () => '<path d="M10 4l24 16-24 16z" fill="currentColor"/>' },
  errorTrigger: { color: "#F07A7A", draw: () => '<path d="M20 4 37 35H3z" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/><path d="M20 15v9" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><circle cx="20" cy="29.5" r="2.2" fill="currentColor"/>' },
  code: { color: "#F0A35E", draw: () => '<text x="20" y="29" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="26" font-weight="700" fill="currentColor">{ }</text>' },
  httpRequest: { color: "#7AA2F7", draw: () => '<circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-width="3"/><ellipse cx="20" cy="20" rx="7" ry="16" fill="none" stroke="currentColor" stroke-width="3"/><path d="M4 20h32" stroke="currentColor" stroke-width="3"/>' },
  dataTable: { color: "#6CC79A", draw: () => '<rect x="4" y="6" width="32" height="28" rx="3" fill="none" stroke="currentColor" stroke-width="3"/><path d="M4 15h32M4 24.5h32M15 6v28" stroke="currentColor" stroke-width="3"/>' },
  telegram: { color: "#5DB0E8", draw: () => '<path d="M3 19 37 5 31 36 19 27l-5 7-1-11 16-13-19 11z" fill="currentColor"/>' },
  respondToWebhook: { color: "#B48EF0", draw: () => '<path d="M34 8v10a8 8 0 0 1-8 8H8" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M15 18 7 26l8 8" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' },
  executeCommand: { color: "#D6D3CC", draw: () => '<rect x="3" y="6" width="34" height="28" rx="4" fill="none" stroke="currentColor" stroke-width="3"/><path d="M10 15l6 5-6 5M19 26h10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' },
  file: { color: "#D6D3CC", draw: () => '<path d="M9 3h15l8 8v26H9z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M24 3v8h8" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>' },
  other: { color: "#B9B6AE", draw: () => '<rect x="8" y="8" width="24" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="3"/>' }
};

const TRIGGERS = /Trigger$|^webhook$/;
function iconFor(type) {
  const t = type.replace(/^n8n-nodes-base\./, "");
  if (ICONS[t]) return ICONS[t];
  if (/File$/.test(t) || /^convertTo/.test(t)) return ICONS.file;
  if (/Trigger$/.test(t)) return ICONS.trigger;
  return ICONS.other;
}

// Wrap a node name into at most two lines of ~14 characters.
function wrap(name, max = 14) {
  const words = name.split(/\s+/);
  const lines = [""];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if (!cur) lines[lines.length - 1] = w;
    else if ((cur + " " + w).length <= max) lines[lines.length - 1] = cur + " " + w;
    else lines.push(w);
  }
  if (lines.length > 2) lines.splice(1, lines.length - 1, lines.slice(1).join(" ").slice(0, max - 1) + "…");
  return lines;
}

const xs = nodes.map((n) => n.position[0]);
const ys = nodes.map((n) => n.position[1]);
const minX = Math.min(...xs);
const minY = Math.min(...ys);
const W = Math.max(...xs) - minX + NODE + PAD * 2;
const H = Math.max(...ys) - minY + NODE + LABEL + PAD + TOP;
const at = new Map(nodes.map((n) => [n.name, { x: n.position[0] - minX + PAD, y: n.position[1] - minY + TOP, type: n.type }]));

const edges = [];
for (const [src, outs] of Object.entries(wf.connections || {})) {
  for (const list of (outs.main || [])) {
    for (const t of (list || [])) {
      const a = at.get(src);
      const b = at.get(t.node);
      if (!a || !b) continue;
      const x1 = a.x + NODE + 6;
      const y1 = a.y + NODE / 2;
      const x2 = b.x - 6;
      const y2 = b.y + NODE / 2;
      const dx = Math.max(48, Math.abs(x2 - x1) / 2);
      edges.push('<path d="M' + x1 + " " + y1 + "C" + (x1 + dx) + " " + y1 + " " + (x2 - dx) + " " + y2 + " " + x2 + " " + y2 + '"/>');
    }
  }
}

const parts = [];
parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" font-family="Inter, system-ui, -apple-system, \'Segoe UI\', Roboto, sans-serif">');
parts.push("<title>" + esc(title) + " — n8n workflow, " + nodes.length + " nodes</title>");
parts.push('<defs><pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.4" fill="' + C.dot + '"/></pattern></defs>');
parts.push('<rect width="100%" height="100%" fill="' + C.bg + '"/><rect width="100%" height="100%" fill="url(#dots)"/>');
parts.push('<text x="' + PAD + '" y="' + (PAD - 4) + '" font-size="32" font-weight="700" fill="' + C.title + '">' + esc(title) + "</text>");
parts.push('<text x="' + PAD + '" y="' + (PAD + 34) + '" font-size="21" fill="' + C.sub + '">n8n workflow · ' + nodes.length + " nodes · rendered from the exported JSON</text>");
parts.push('<g fill="none" stroke="' + C.edge + '" stroke-width="2.5">' + edges.join("") + "</g>");

for (const [name, p] of at) {
  const ic = iconFor(p.type);
  const isTrigger = TRIGGERS.test(p.type.replace(/^n8n-nodes-base\./, ""));
  const box = isTrigger
    ? '<path d="M' + (p.x + 40) + " " + p.y + "H" + (p.x + 88) + "a12 12 0 0 1 12 12v76a12 12 0 0 1-12 12H" + (p.x + 40) + "a40 40 0 0 1-40-40v-20a40 40 0 0 1 40-40z" + '" fill="' + C.node + '" stroke="' + C.nodeBorder + '" stroke-width="2"/>'
    : '<rect x="' + p.x + '" y="' + p.y + '" width="' + NODE + '" height="' + NODE + '" rx="12" fill="' + C.node + '" stroke="' + C.nodeBorder + '" stroke-width="2"/>';
  const handles =
    (isTrigger ? "" : '<rect x="' + (p.x - 5) + '" y="' + (p.y + NODE / 2 - 8) + '" width="6" height="16" rx="2" fill="' + C.edge + '"/>') +
    '<circle cx="' + (p.x + NODE + 2) + '" cy="' + (p.y + NODE / 2) + '" r="5" fill="' + C.edge + '"/>';
  const label = wrap(name).map((line, i) =>
    '<text x="' + (p.x + NODE / 2) + '" y="' + (p.y + NODE + 28 + i * 25) + '" text-anchor="middle" font-size="21" font-weight="500" fill="' + C.label + '" stroke="' + C.bg + '" stroke-width="6" stroke-linejoin="round" paint-order="stroke">' + esc(line) + "</text>"
  ).join("");
  parts.push("<g>" + box + handles + '<g transform="translate(' + (p.x + 30) + " " + (p.y + 30) + ')" color="' + ic.color + '">' + ic.draw() + "</g>" + label + "</g>");
}
parts.push("</svg>");

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, parts.join("\n") + "\n");

// Camera path for the card: node centres left to right, with the height smoothed (median of 5) so
// the view follows the flow instead of bobbing into every side branch. Saved to data/canvases.js,
// keyed by the SVG's path from the site root, which is what content.js uses as `canvas`.
const centres = [...at.values()].map((p) => [p.x + NODE / 2, p.y + NODE / 2 + 20]).sort((a, b) => a[0] - b[0]);
const median = (arr) => arr.slice().sort((a, b) => a - b)[Math.floor(arr.length / 2)];
const camera = centres.map(([x], i) => [x, median(centres.slice(Math.max(0, i - 2), i + 3).map((c) => c[1]))]);

const root = path.resolve(__dirname, "..");
const key = path.relative(root, path.resolve(output)).split(path.sep).join("/");
const dataFile = path.join(root, "data", "canvases.js");
let all = {};
if (fs.existsSync(dataFile)) {
  all = JSON.parse(fs.readFileSync(dataFile, "utf8").replace(/^[\s\S]*?window\.CANVASES = /, "").replace(/;\s*$/, ""));
}
all[key] = { w: W, h: H, nodes: nodes.length, path: camera };
const sorted = Object.fromEntries(Object.keys(all).sort().map((k) => [k, all[k]]));
fs.writeFileSync(dataFile, "// Generated by tools/build-canvas.js: canvas sizes and camera paths. Do not edit by hand.\nwindow.CANVASES = " + JSON.stringify(sorted) + ";\n");
console.log(key + ": " + nodes.length + " nodes, " + edges.length + " connections, " + W + "x" + H);
