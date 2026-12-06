/*
  All site content you'll edit lives here.

  - Fill every value that still looks like [SOMETHING] (also listed in README.md under "To fill in").
  - To add a featured workflow, copy one object in `projects` and edit it. Nothing else needs to change.
  - Featured card media: loomUrl wins, then demo and/or canvas, then thumb, else a "Demo coming soon" placeholder.
      loomUrl   : Loom share link, e.g. "https://www.loom.com/share/abc123" (embedded automatically)
      demo      : key of a replay: a chat in data/demos.js (tools/build-demos.js) or a feed run in data/feed-demos.js (tools/build-feed-demo.js)
      canvas    : workflow canvas SVG (built by tools/build-canvas.js); with demo, a toggle switches between them
      githubUrl : link to the exported workflow JSON ("View workflow JSON →")
      repoUrl   : optional link to the repo itself ("Source code →"); leave "" or omit
      thumb     : optional screenshot, e.g. "assets/thumbs/repair-kit-catalog.png"
  - Leave a URL as "" to hide its link.
*/
window.CONTENT = {
  site: {
    email: "ayingdhan@gmail.com",
    github: "https://github.com/ayingdhan-ui",
    linkedin: "https://www.linkedin.com/in/anthony-aying-694706264/",
    cvFile: "Dhan-Anthony-Aying-CV.pdf" // file inside assets/cv/
  },

  projects: [
    {
      num: "01",
      status: "Live · self-hosted",
      title: "Repair Kit Catalog Bot",
      problem: "Forklift seal repair kits lived in manuals, handbooks and memory. Looking up or assembling a kit was slow and error-prone.",
      built: "A Telegram bot on self-hosted n8n that walks the user through entering a kit (seal type, ID-OD-H size, qty, notes), assigns a kit part number, and logs it to Google Sheets, ready to link to inventory.",
      result: "[RESULT — e.g. X kits catalogued · lookup time cut from __ to __]",
      tools: ["n8n", "Telegram", "Google Sheets"],
      loomUrl: "",
      demo: "repair-kit",
      canvas: "assets/workflows/repair-kit-bot.svg",
      githubUrl: "https://github.com/ayingdhan-ui/daca-telegram-bots/blob/main/n8n-workflows/repair-kit-bot.json",
      repoUrl: "https://github.com/ayingdhan-ui/daca-telegram-bots",
      thumb: ""
    },
    {
      num: "02",
      status: "Live · self-hosted",
      title: "Parts Search Bot",
      problem: "Answering \"do we have this part, and how much?\" meant searching a ~1,300-part inventory sheet by hand, and the same part can go by an item code, an old code or an OEM number.",
      built: "A Telegram bot on self-hosted n8n that finds a part by code, old code, OEM number or a few words, typos included. When there are too many matches it asks one narrowing question, and each role sees only its own prices: owners get supplier price and exact stock, agents don't.",
      result: "Repeat searches answer in under 1 s, down from 2–3.7 s",
      tools: ["n8n", "Telegram", "Google Sheets", "JavaScript"],
      loomUrl: "",
      demo: "parts-search",
      canvas: "assets/workflows/parts-search-bot.svg",
      githubUrl: "https://github.com/ayingdhan-ui/daca-telegram-bots/blob/main/n8n-workflows/parts-search-bot.json",
      repoUrl: "https://github.com/ayingdhan-ui/daca-telegram-bots",
      thumb: ""
    },
    {
      num: "03",
      status: "Live · iterating",
      title: "AI Prospect Finder",
      problem: "Finding businesses that use forklifts in South Luzon meant hours of manual searching.",
      built: "An n8n workflow that collects possible customers, has an LLM grade each lead against a fit profile, and outputs a ranked list. Currently tuning token usage and the grading threshold.",
      result: "[RESULT — e.g. __ qualified leads/week · cost per lead ₱__]",
      tools: ["n8n", "LLM API", "Google Sheets"],
      loomUrl: "",
      canvas: "assets/workflows/ai-prospect-finder.svg",
      githubUrl: "",
      thumb: ""
    },
    {
      num: "04",
      status: "In build",
      title: "Photo-to-Facebook Post Generator",
      problem: "Writing a product post for every part took time, so posting was inconsistent.",
      built: "Send a product photo, the bot asks for the details, then fills a branded template and returns a ready-to-post Facebook caption.",
      result: "[RESULT — e.g. post time cut from ~20 min to ~2 min]",
      tools: ["n8n", "Telegram", "LLM API"],
      loomUrl: "",
      githubUrl: "",
      thumb: ""
    },
    {
      num: "05",
      status: "Demo · sample data",
      title: "Supplier Product Feed Processor",
      problem: "Supplier price lists arrive as messy CSV files: stray spaces, mixed case, missing fields, the same part listed twice. Cleaning and pricing them by hand is slow, and bad rows slip through.",
      built: "An n8n workflow that cleans each row, converts the USD cost to a peso price (30% markup, 12% VAT, rounded up to the next ₱50) and writes it to Google Sheets. Bad rows and repeated SKUs go to an Error Log with the reason instead of being dropped, and running the same feed again updates rows instead of duplicating them.",
      result: "Sample feed: 16 rows in → 11 priced, 3 flagged with a reason, 2 blank lines skipped",
      tools: ["n8n", "Google Sheets", "JavaScript"],
      loomUrl: "",
      demo: "supplier-feed",
      canvas: "assets/workflows/supplier-feed-processor.svg",
      githubUrl: "https://github.com/ayingdhan-ui/portfolio/blob/main/demos/supplier-feed-processor/workflow.json",
      repoUrl: "https://github.com/ayingdhan-ui/portfolio/tree/main/demos/supplier-feed-processor",
      thumb: ""
    }
  ],

  otherBuilds: [
    {
      title: "Inventory Management System",
      description: "Apps Script system for a 1,250-item parts inventory with a Forms sidebar and audit log. Diagnosed and fixed quantity-write and duplicate-barcode bugs.",
      tools: ["Google Apps Script", "Sheets"]
    },
    {
      title: "Invoice Batch Processor",
      description: "Batch-reads historical sales invoice PDFs and extracts structured line-item data into a sheet.",
      tools: ["Apps Script", "Drive", "PDF parsing"]
    },
    {
      title: "Business Ledger Dashboard",
      description: "Receipts and sales PDFs dropped in Drive are transcribed by AI into a ledger, giving a live view of profit and VAT position.",
      tools: ["Sheets", "Claude API", "Supabase (next)"]
    }
  ]
};
