/* Private stats page: reads every page counter back from Abacus and ranks them. */
(function () {
  "use strict";

  var body = document.getElementById("statsBody");
  if (!body || !window.fetch) return;

  var NS = "dwainsnickles.github.io";
  var API = "https://abacus.jasoncameron.dev/get/" + NS + "/";

  var FIXED = [
    { key: "home", label: "Home", href: "index.html" },
    { key: "projects", label: "Repositories", href: "projects.html" },
    { key: "about", label: "About", href: "about.html" },
    { key: "contact", label: "Contact", href: "contact.html" }
  ];

  /* A missing key answers 404 with {"error":"Key not found"}: that is a real
     zero, because the page simply has no views yet. A dead service fails the
     request, and so does any status other than 200 or 404: that is null, so the
     row can say "—" instead of pretending the page had no visitors. */
  function read(key) {
    return fetch(API + encodeURIComponent(key), { cache: "no-store" })
      .then(function (res) {
        if (res.status === 404) return 0;
        if (!res.ok) return null;
        return res.json().then(function (data) {
          var n = data ? Number(data.value) : NaN;
          return isFinite(n) ? n : null;
        });
      })
      .catch(function () { return null; });
  }

  function json(url) {
    return fetch(url, { cache: "no-store" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; });
  }

  function row(row, max) {
    var wrap = document.createElement("div");
    wrap.className = "stat";

    var name = document.createElement("span");
    name.className = "stat__name";
    var link = document.createElement("a");
    link.href = row.href;
    link.textContent = row.label;
    name.appendChild(link);
    if (row.caseStudy) {
      var tag = document.createElement("span");
      tag.className = "stat__tag";
      tag.textContent = "case study";
      name.appendChild(tag);
    }

    var bar = document.createElement("span");
    bar.className = "stat__bar";
    var fill = document.createElement("span");
    var pct = (row.value && max) ? Math.max(3, Math.round((row.value / max) * 100)) : 0;
    fill.style.width = pct + "%";
    bar.appendChild(fill);

    var num = document.createElement("span");
    num.className = "stat__n";
    num.textContent = row.value === null ? "—" : row.value.toLocaleString("en-US");

    wrap.appendChild(name);
    wrap.appendChild(bar);
    wrap.appendChild(num);
    return wrap;
  }

  function render(rows) {
    var known = rows.filter(function (item) { return typeof item.value === "number"; });
    var total = known.reduce(function (sum, item) { return sum + item.value; }, 0);
    var max = known.reduce(function (best, item) { return Math.max(best, item.value); }, 0);
    var unreadable = rows.length - known.length;

    rows.sort(function (a, b) {
      var av = a.value === null ? -1 : a.value;
      var bv = b.value === null ? -1 : b.value;
      return bv - av;
    });

    body.textContent = "";
    rows.forEach(function (item) { body.appendChild(row(item, max)); });

    var totalLine = document.getElementById("statsTotal");
    if (totalLine) {
      totalLine.textContent = unreadable
        ? total.toLocaleString("en-US") + " views across " + known.length + " readable counters · "
          + unreadable + " could not be read"
        : total.toLocaleString("en-US") + " views across " + rows.length + " counters";
    }
  }

  /* The MaxBox tour page keeps its own keys and its own panel, so these numbers
     never mix with the page views in the list above: `maxbox` counts page views,
     `maxbox-plays` counts the times the tour video was played and `maxbox-apk`
     counts every APK download click on the site, the tour page and the
     downloads page. */
  var VIDEO_KEYS = [
    { key: "maxbox", label: "Video page views", one: "view", many: "views" },
    { key: "maxbox-plays", label: "Tour video plays", one: "play", many: "plays" },
    { key: "maxbox-apk", label: "APK download clicks", one: "click", many: "clicks" }
  ];

  function renderVideo(values) {
    var box = document.getElementById("videoStats");
    if (!box) return;

    var max = values.reduce(function (best, item) {
      return typeof item.value === "number" ? Math.max(best, item.value) : best;
    }, 0);

    box.textContent = "";
    values.forEach(function (item) {
      box.appendChild(row({ label: item.label, href: "maxbox.html", value: item.value }, max));
    });

    var line = document.getElementById("videoTotal");
    if (line) {
      var parts = [];
      values.forEach(function (item) {
        if (typeof item.value === "number") {
          parts.push(item.value.toLocaleString("en-US") + " " + (item.value === 1 ? item.one : item.many));
        }
      });
      line.textContent = parts.length
        ? parts.join(" · ") + " · separate from the page totals above"
        : "These counters could not be read · they are not in the page totals";
    }
  }

  Promise.all(VIDEO_KEYS.map(function (item) {
    return read(item.key).then(function (value) {
      return { label: item.label, one: item.one, many: item.many, value: value };
    });
  })).then(renderVideo);

  /* Separate HelpDesk download request counter. It stays out of the video
     panel and its total so the existing MaxBox counters do not change. */
  var REQUEST_KEY = {
    key: "maxbox-download-requests",
    label: "MaxBox HelpDesk Download Requests",
    href: "maxbox.html"
  };

  read(REQUEST_KEY.key).then(function (value) {
    var box = document.getElementById("requestStats");
    if (!box) return;
    box.textContent = "";
    box.appendChild(row({
      label: REQUEST_KEY.label,
      href: REQUEST_KEY.href,
      value: value
    }, typeof value === "number" ? value : 0));
  });

  Promise.all([json("data/details.json"), json("data/repos.json")]).then(function (results) {
    var details = results[0];
    var index = results[1];
    var titles = {};

    ((index && index.repos) || []).forEach(function (repo) {
      titles[repo.name] = repo.title || repo.name;
    });

    var rows = FIXED.slice();
    var names = (details && details.repos) ? Object.keys(details.repos) : [];

    names.forEach(function (name) {
      rows.push({
        key: "repo-" + name,
        label: titles[name] || name,
        href: "repo/" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") + ".html",
        caseStudy: true
      });
    });

    Promise.all(rows.map(function (item) {
      return read(item.key).then(function (value) {
        return { label: item.label, href: item.href, caseStudy: item.caseStudy, value: value };
      });
    })).then(render);
  });
})();
