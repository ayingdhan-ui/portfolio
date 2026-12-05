#!/usr/bin/env node
// Prints tools/cv/cv.html to assets/cv/Dhan-Anthony-Aying-CV.pdf with headless Edge or Chrome
// (whichever is installed), then reports the page count. Fonts load from Google Fonts, so run it online.
//
//   node tools/cv/build-cv.js

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { pathToFileURL } = require("url");

const root = path.resolve(__dirname, "..", "..");
const input = path.join(__dirname, "cv.html");
const output = path.join(root, "assets", "cv", "Dhan-Anthony-Aying-CV.pdf");

const candidates = [
  process.env.CHROME_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium"
].filter(Boolean);
const browser = candidates.find((p) => fs.existsSync(p));
if (!browser) {
  console.error("No Edge or Chrome found. Set CHROME_PATH to one.");
  process.exit(2);
}

fs.mkdirSync(path.dirname(output), { recursive: true });
execFileSync(browser, [
  "--headless=new",
  "--disable-gpu",
  "--no-pdf-header-footer",
  "--virtual-time-budget=8000",
  "--print-to-pdf=" + output,
  pathToFileURL(input).href
], { stdio: "ignore" });

const pdf = fs.readFileSync(output, "latin1");
const pages = (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length;
console.log(path.relative(root, output) + ": " + pages + " page(s), " + Math.round(fs.statSync(output).size / 1024) + " KB");
