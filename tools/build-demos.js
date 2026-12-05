#!/usr/bin/env node
// Builds data/demos.js: chat replays for the project cards.
//
// Each replay is produced by calling the bots' real handle() functions from the daca-telegram-bots
// repo with that repo's own test fixtures (sample inventory, made-up prices), so what the site shows
// is exactly what the code answers. Nothing in the replies is typed by hand.
//
//   node tools/build-demos.js <path to a daca-telegram-bots checkout>

const fs = require("fs");
const path = require("path");

const repo = process.argv[2];
if (!repo || !fs.existsSync(path.join(repo, "bots"))) {
  console.error("Usage: node tools/build-demos.js <path to a daca-telegram-bots checkout>");
  process.exit(2);
}
const req = (p) => require(path.resolve(repo, p));
const { parseUsers } = req("shared/src/users");

const OWNER = 100200300;
const USERS = parseUsers([
  ["user_id", "name", "role", "active", "bots"],
  [String(OWNER), "Alex", "owner", "TRUE", "repair_kit, parts"]
]);

// Telegram HTML (b, i, code, pre, a) -> [{ text, b, i, code, pre, a }] runs, so the page never needs innerHTML.
function toRuns(html) {
  const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  const runs = [];
  const on = {};
  const re = /<(\/?)(b|i|code|pre|a)(?:\s[^>]*)?>/g;
  let at = 0;
  let m;
  const push = (text) => {
    if (!text) return;
    const run = { text: decode(text) };
    for (const k of Object.keys(on)) if (on[k]) run[k] = true;
    runs.push(run);
  };
  while ((m = re.exec(html))) {
    push(html.slice(at, m.index));
    on[m[2]] = !m[1];
    at = re.lastIndex;
  }
  push(html.slice(at));
  if (/<[a-z]/i.test(runs.map((r) => r.text).join(""))) throw new Error("Unhandled tag in: " + html);
  return runs;
}

// A small chat that records every step the way the replay shows it.
function chat(callHandle) {
  let row = {};
  let updateId = 1000;
  let msgId = 1;
  let last = null;
  const steps = [];

  function run(update) {
    const r = callHandle({ update, sessionRow: row });
    if (r.session) row = r.session;
    const res = r.response || {};
    const kb = ((res.reply_markup || {}).inline_keyboard || []).map((line) => line.map((b) => b.text));
    if (res.method === "sendMessage") {
      last = { id: ++msgId, raw: (res.reply_markup || {}).inline_keyboard || [] };
      steps.push({ type: "bot", id: last.id, runs: toRuns(res.text), kb: kb });
    } else if (res.method === "editMessageText") {
      last = { id: res.message_id, raw: res.reply_markup.inline_keyboard };
      steps.push({ type: "edit", id: last.id, runs: toRuns(res.text), kb: kb });
    } else {
      throw new Error("Unexpected reply: " + JSON.stringify(res).slice(0, 200));
    }
  }

  return {
    steps: steps,
    send(text) {
      steps.push({ type: "user", text: text, paste: text.includes("\n") });
      run({ update_id: ++updateId, message: { message_id: ++msgId, from: { id: OWNER, first_name: "Alex" }, chat: { id: OWNER, type: "private" }, text: text } });
    },
    tap(label) {
      const b = last.raw.flat().find((x) => x.text === label || x.text.includes(label));
      if (!b) throw new Error('No button "' + label + '": ' + last.raw.flat().map((x) => x.text).join(" | "));
      steps.push({ type: "tap", id: last.id, label: b.text });
      run({ update_id: ++updateId, callback_query: { id: "cb" + updateId, data: b.callback_data, from: { id: OWNER }, message: { message_id: last.id, chat: { id: OWNER, type: "private" } } } });
    }
  };
}

function partsSearch() {
  const { handle } = req("bots/parts-search/src/partsBot");
  const { INVENTORY } = req("bots/parts-search/tests/fixtures");
  const now = new Date("2026-11-13T06:05:22Z");
  const c = chat(({ update, sessionRow }) => handle({ update, sessionRow, users: USERS, inventory: INVENTORY, now }));
  c.send("accelerator cable");
  c.tap("TCM (");
  c.tap("TCM-ACC-CBL-002");
  c.send("may stock ba kayo ng kingpin clark?");
  return {
    bot: "DACA Parts Search",
    summary: "Chat replay: a search for \"accelerator cable\" finds 7 parts, the bot asks which brand, TCM narrows it to 3, and tapping one shows the part card with stock and prices. A question in Taglish, \"may stock ba kayo ng kingpin clark?\", goes straight to the right kingpin kit.",
    steps: c.steps
  };
}

function repairKit() {
  const { handle, finishSave } = req("bots/repair-kit/src/bot");
  const { planSave } = req("bots/repair-kit/src/saveKit");
  const { LISTS, EXAMPLE_KIT } = req("bots/repair-kit/tests/fixtures");
  const now = new Date("2026-11-17T11:40:00Z");
  const kits = [];
  let counter = 1;

  // The same fake Google Sheets answer the repo's tests use for the save.
  const kv = (k, v) => ({ values: [{ formattedValue: k }, { formattedValue: String(v), effectiveValue: typeof v === "number" ? { numberValue: v } : { stringValue: v } }] });
  const sheetAnswer = (next) => ({
    statusCode: 200,
    body: {
      sheets: [
        { properties: { sheetId: 0, title: "Kits" } },
        { properties: { sheetId: 1, title: "Kit_Items" } },
        { properties: { sheetId: 5, title: "Settings" }, data: [{ rowData: [{ values: [{ formattedValue: "key" }, { formattedValue: "value" }] }, kv("next_kit_no", next), kv("kit_prefix", "RK-"), kv("kit_digits", 4), kv("default_seal_brand", "NOK")] }] }
      ]
    }
  });

  const c = chat(({ update, sessionRow }) => {
    const lists = Object.assign({}, LISTS, { kits: LISTS.kits.concat(kits) });
    let r = handle({ update, sessionRow, users: USERS, lists, now });
    if (r.save) {
      const plan = planSave({ save: r.save, response: sheetAnswer(counter), kits: lists.kits, now });
      if (!plan.ok) throw new Error("Save failed: " + plan.error);
      counter = plan.kitNo + 1;
      kits.push(plan.kit);
      r = finishSave({ bot: r, ok: true, partNo: plan.partNo, kit: plan.kit, reason: "", sheetUrl: "https://example.com/sheet", lists });
    }
    return r;
  });
  c.send("/start");
  c.tap("New kit – paste");
  c.send(EXAMPLE_KIT);
  c.tap("Save");
  return {
    bot: "DACA Repair Kits",
    summary: "Chat replay: the user picks \"New kit – paste\" and pastes a handwritten tilt-cylinder kit list. The bot reads all 6 seal lines, shows them for review, and one tap on Save stores it as kit RK-0001.",
    steps: c.steps
  };
}

const demos = { "parts-search": partsSearch(), "repair-kit": repairKit() };
const out = path.join(__dirname, "..", "data", "demos.js");
const header = "// Generated by tools/build-demos.js from the bots' real code and test fixtures. Do not edit by hand.\n";
fs.writeFileSync(out, header + "window.DEMOS = " + JSON.stringify(demos, null, 1) + ";\n");
for (const [k, d] of Object.entries(demos)) console.log(k + ": " + d.steps.length + " steps");
console.log("Wrote " + path.relative(process.cwd(), out));
