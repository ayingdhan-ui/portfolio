/* Renders cards and links from window.CONTENT (data/content.js). Classic script so it works from file://. */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      var value = attrs[key];
      if (value === null || value === undefined || value === false) return;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else node.setAttribute(key, value === true ? "" : value);
    });
    (children || []).forEach(function (child) {
      if (child) node.append(child);
    });
    return node;
  }

  function joinTools(tools) {
    return Array.isArray(tools) ? tools.join(" · ") : tools || "";
  }

  // "https://www.loom.com/share/<id>?sid=..." -> "https://www.loom.com/embed/<id>"
  function loomEmbedUrl(url) {
    var match = /loom\.com\/(?:share|embed)\/([A-Za-z0-9]+)/.exec(url || "");
    return match ? "https://www.loom.com/embed/" + match[1] : "";
  }

  function playIcon() {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 56 56");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("cx", "28");
    circle.setAttribute("cy", "28");
    circle.setAttribute("r", "26");
    circle.setAttribute("fill", "none");
    circle.setAttribute("stroke", "currentColor");
    circle.setAttribute("stroke-width", "2");
    var triangle = document.createElementNS(SVG_NS, "path");
    triangle.setAttribute("d", "M23 18.5v19l15-9.5z");
    triangle.setAttribute("fill", "currentColor");
    svg.append(circle, triangle);
    return svg;
  }

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function svgIcon(d) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "currentColor");
    svg.append(path);
    return svg;
  }

  // Workflow canvas. With a camera path from data/canvases.js, the image is shown at a readable zoom
  // and a camera glides along the nodes; otherwise (or with reduced motion) it scrolls by hand.
  var CANVAS_ZOOM = 0.65;
  var CANVAS_SPEED = 45; // screen pixels per second

  function canvasView(project) {
    var info = window.CANVASES && window.CANVASES[project.canvas];
    var img = el("img", {
      class: "canvas-img",
      src: project.canvas,
      alt: "n8n workflow canvas for " + project.title + (info ? ", " + info.nodes + " nodes" : ""),
      decoding: "async"
    });
    var view = el("div", { class: "media-view view-canvas" + (info && !reduceMotion ? " is-tour" : "") }, [img]);
    var anim = null;
    var wanted = false;
    var visible = false;
    var size = "";

    function layout() {
      var bw = view.clientWidth;
      var bh = view.clientHeight;
      if (!info || !bw || !bh || size === bw + "x" + bh) return;
      size = bw + "x" + bh;
      // About 4 nodes across on desktop, a little wider on phones; never shorter than the box.
      var s = Math.max(bh / info.h, Math.min(CANVAS_ZOOM, Math.max(0.45, bw / 950)));
      if (info.w * s < bw) s = Math.min(bw / info.w, bh / info.h);
      var w = info.w * s;
      var h = info.h * s;
      img.style.width = w + "px";
      img.style.height = h + "px";
      if (anim) anim.cancel();
      anim = null;
      if (reduceMotion) return;

      var clamp = function (v, lo, hi) { return lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)); };
      var points = info.path.map(function (p) {
        return [clamp(bw / 2 - p[0] * s, bw - w, 0), clamp(bh / 2 - p[1] * s, bh - h, 0)];
      });
      var dist = [0];
      for (var i = 1; i < points.length; i++) {
        dist.push(dist[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
      }
      var total = dist[dist.length - 1];
      if (total < 1) {
        img.style.transform = "translate(" + points[0][0] + "px," + points[0][1] + "px)";
        return;
      }
      anim = img.animate(points.map(function (p, i) {
        return { transform: "translate(" + p[0] + "px," + p[1] + "px)", offset: dist[i] / total };
      }), {
        duration: Math.max(8000, total / CANVAS_SPEED * 1000),
        iterations: Infinity,
        direction: "alternate",
        easing: "ease-in-out",
        delay: 800,
        fill: "both"
      });
      sync();
    }

    function sync() {
      if (!anim) return;
      if (wanted && visible) anim.play();
      else anim.pause();
    }

    img.addEventListener("load", layout);
    if (window.ResizeObserver) new ResizeObserver(layout).observe(view);
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      sync();
    }, { threshold: 0.2 }).observe(view);

    return {
      node: view,
      moves: Boolean(info) && !reduceMotion,
      setPlaying: function (on) {
        wanted = on;
        if (on) layout();
        sync();
      }
    };
  }

  // Replay kinds for project.demo: a bot conversation (DemoPlayer) or a data feed run (FeedPlayer).
  var REPLAYS = {
    chat: { player: "DemoPlayer", name: "the chat replay", note: "Replay: real bot code, sample data" },
    feed: { player: "FeedPlayer", name: "the feed replay", note: "Replay: real workflow code, sample data" }
  };

  // Replay (project.demo) and/or workflow canvas (project.canvas), with a toggle when there are both.
  function renderViews(project) {
    var demo = project.demo && window.DEMOS ? window.DEMOS[project.demo] : null;
    var replay = demo ? REPLAYS[demo.kind || "chat"] : null;
    var Player = replay ? window[replay.player] : null;
    if (!Player) demo = null;
    var canvas = project.canvas ? canvasView(project) : null;
    var views = [];
    if (demo) views.push({ key: "demo", label: "Demo", node: el("div", { class: "media-view view-demo" }) });
    if (canvas) views.push({ key: "canvas", label: "n8n workflow", node: canvas.node });
    if (!views.length) return null;

    var box = el("div", { class: "project-media has-views" + (demo ? " is-tall" : "") }, views.map(function (v) { return v.node; }));
    var player = demo ? Player.mount(views[0].node, demo) : null;
    var note = el("p", { class: "media-note" });
    var buttons = [];
    var current = views[0].key;
    var paused = false;

    // Anything that moves on its own gets a pause button (WCAG 2.2.2).
    var pauseBtn = null;
    if (!reduceMotion && (demo || (canvas && canvas.moves))) {
      pauseBtn = el("button", { type: "button", class: "media-pause" });
      pauseBtn.addEventListener("click", function () {
        paused = !paused;
        sync();
      });
      box.append(pauseBtn);
    }

    function sync() {
      if (player) {
        player.setActive(current === "demo");
        player.setPaused(paused);
      }
      if (canvas) canvas.setPlaying(current === "canvas" && !paused);
      if (pauseBtn) {
        pauseBtn.textContent = "";
        pauseBtn.append(
          svgIcon(paused ? "M4 2.5v11l9-5.5z" : "M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"),
          el("span", { class: "visually-hidden", text: (paused ? "Play " : "Pause ") + (current === "demo" ? replay.name : "the workflow tour") })
        );
      }
    }

    function show(key) {
      current = key;
      views.forEach(function (v, i) {
        v.node.hidden = v.key !== key;
        if (buttons[i]) buttons[i].setAttribute("aria-pressed", String(v.key === key));
      });
      note.textContent = "";
      if (key === "demo") {
        note.append(replay.note);
      } else {
        note.append("From the exported workflow JSON · ");
        note.append(el("a", { href: project.canvas, target: "_blank", rel: "noopener" }, [
          document.createTextNode("Open full size"),
          el("span", { class: "visually-hidden", text: " (" + project.title + " workflow)" }),
          el("span", { "aria-hidden": "true", text: " ↗" })
        ]));
      }
      sync();
    }

    var bar = el("div", { class: "media-bar" });
    if (views.length > 1) {
      buttons = views.map(function (v) {
        var b = el("button", { type: "button", text: v.label });
        b.addEventListener("click", function () { show(v.key); });
        return b;
      });
      bar.append(el("div", { class: "media-toggle", role: "group", "aria-label": "Media for " + project.title }, buttons));
    }
    bar.append(note);
    show(current);
    return el("div", { class: "project-media-wrap" }, [box, bar]);
  }

  function renderMedia(project) {
    var embed = loomEmbedUrl(project.loomUrl);
    if (embed) {
      return el("div", { class: "project-media" }, [
        el("iframe", {
          src: embed,
          title: "Demo video: " + project.title,
          loading: "lazy",
          allow: "fullscreen",
          allowfullscreen: true
        })
      ]);
    }
    var views = renderViews(project);
    if (views) return views;
    if (project.thumb) {
      return el("div", { class: "project-media" }, [
        el("img", {
          src: project.thumb,
          alt: "n8n workflow canvas for " + project.title,
          loading: "lazy",
          decoding: "async"
        })
      ]);
    }
    return el("div", { class: "project-media is-placeholder" }, [
      playIcon(),
      el("span", { text: "Demo coming soon" })
    ]);
  }

  function textLink(href, label, projectTitle) {
    if (!href) return null;
    return el("a", { class: "text-link", href: href, target: "_blank", rel: "noopener" }, [
      document.createTextNode(label),
      el("span", { class: "visually-hidden", text: " for " + projectTitle }),
      el("span", { "aria-hidden": "true", text: " →" })
    ]);
  }

  function fact(label, value, ddClass) {
    return el("div", null, [
      el("dt", { class: "label", text: label }),
      el("dd", { class: ddClass || null, text: value })
    ]);
  }

  function renderProject(project, index) {
    var titleId = "project-" + (index + 1) + "-title";
    var links = [
      textLink(project.githubUrl, "View workflow JSON", project.title),
      textLink(project.repoUrl, "Source code", project.title),
      textLink(project.loomUrl, "Watch demo", project.title)
    ].filter(Boolean);

    return el("article", { class: "project-card", "aria-labelledby": titleId }, [
      renderMedia(project),
      el("div", { class: "project-body" }, [
        el("div", { class: "project-meta" }, [
          el("span", { class: "badge-num", text: project.num }),
          project.status ? el("span", { class: "status-pill", text: project.status }) : null
        ]),
        el("h3", { id: titleId, text: project.title }),
        el("dl", { class: "facts" }, [
          fact("Problem", project.problem),
          fact("What I built", project.built),
          fact("Result", project.result, "result")
        ]),
        el("p", { class: "tools-line" }, [
          el("span", { class: "visually-hidden", text: "Tools: " }),
          document.createTextNode(joinTools(project.tools))
        ]),
        links.length ? el("p", { class: "project-links" }, links) : null
      ])
    ]);
  }

  function renderOtherBuild(build) {
    return el("article", { class: "other-card" }, [
      el("h3", { text: build.title }),
      el("p", { text: build.description }),
      el("p", { class: "tools-line" }, [
        el("span", { class: "visually-hidden", text: "Tools: " }),
        document.createTextNode(joinTools(build.tools))
      ])
    ]);
  }

  function applySiteLinks(site) {
    document.querySelectorAll("[data-link]").forEach(function (a) {
      switch (a.getAttribute("data-link")) {
        case "cv":
          if (site.cvFile) a.href = "assets/cv/" + encodeURIComponent(site.cvFile);
          break;
        case "github":
          if (site.github) a.href = site.github;
          break;
        case "linkedin":
          if (site.linkedin) a.href = site.linkedin;
          break;
        case "email":
          if (site.email) {
            a.href = "mailto:" + site.email;
            a.textContent = site.email;
          }
          break;
      }
    });
  }

  function init() {
    var content = window.CONTENT;
    if (!content) return;

    applySiteLinks(content.site || {});

    var projectList = document.getElementById("project-list");
    (content.projects || []).forEach(function (project, i) {
      projectList.append(renderProject(project, i));
    });

    var otherList = document.getElementById("other-list");
    (content.otherBuilds || []).forEach(function (build) {
      otherList.append(renderOtherBuild(build));
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
