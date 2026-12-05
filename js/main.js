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
