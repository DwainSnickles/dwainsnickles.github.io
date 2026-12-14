/* MaxBox rep comments: send one comment, and show the saved list.
   The server is the small worker in worker/index.js. This file only talks to it. */
(function () {
  "use strict";

  // Read the address on each call, so a test can set it after the page loads.
  function api() {
    return String(window.REP_API_URL || "").replace(/\/$/, "");
  }

  function isReady() {
    var url = api();
    return url.length > 0 && url.indexOf("PASTE") !== 0;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function send(comment) {
    if (!isReady()) return Promise.reject(new Error("no server"));
    return window.fetch(api() + "/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(comment)
    }).then(function (reply) {
      if (!reply.ok) throw new Error("send failed");
      return reply.json();
    });
  }

  function load() {
    if (!isReady()) return Promise.reject(new Error("no server"));
    return window.fetch(api() + "/comments", { cache: "no-store" }).then(function (reply) {
      if (!reply.ok) throw new Error("read failed");
      return reply.json();
    }).then(function (body) {
      return Array.isArray(body.comments) ? body.comments : [];
    });
  }

  /* ---------- the form ---------- */
  var form = document.getElementById("repForm");
  if (form) {
    var box = document.getElementById("repFormBox");
    var thanks = document.getElementById("repThanks");
    var status = document.getElementById("repStatus");
    var button = document.getElementById("repSend");

    var setStatus = function (text, warn) {
      status.textContent = text;
      status.className = "form-status" + (warn ? " is-warn" : "");
    };

    if (!isReady()) {
      button.disabled = true;
      setStatus("The comments server is not set up yet.", true);
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var name = document.getElementById("repName").value.trim();
      var store = document.getElementById("repStore").value.trim();
      var message = document.getElementById("repMessage").value.trim();
      var honey = document.getElementById("repHoney").value;

      if (honey) return; // a bot filled the trap

      if (!name) {
        setStatus("Add your name first.", true);
        return;
      }
      if (message.length < 10) {
        setStatus("Write a few more words in your comment.", true);
        return;
      }

      button.disabled = true;
      setStatus("Saving your comment…");

      send({ name: name, store: store, message: message })
        .then(function () {
          if (box) box.hidden = true;
          if (thanks) thanks.hidden = false;
          setStatus("");
        })
        .catch(function () {
          setStatus("Your comment did not save. Check the connection and try again.", true);
          button.disabled = false;
        });
    });
  }

  /* ---------- the list ---------- */
  var list = document.getElementById("repList");
  if (list) {
    var listStatus = document.getElementById("repListStatus");
    var listCount = document.getElementById("repCount");

    var say = function (text, warn) {
      listStatus.textContent = text;
      listStatus.className = "form-status" + (warn ? " is-warn" : "");
    };

    var show = function (comments) {
      list.innerHTML = "";
      if (listCount) {
        listCount.textContent = comments.length === 0
          ? "No comments yet"
          : comments.length + (comments.length === 1 ? " comment" : " comments");
      }
      if (comments.length === 0) {
        say("No comments yet. Be the first rep to write one.");
        return;
      }
      say("");
      comments.forEach(function (item) {
        var when = item.when ? new Date(item.when).toLocaleString() : "";
        var who = escapeHtml(item.name);
        var where = item.store ? ' <span class="rep__store">' + escapeHtml(item.store) + "</span>" : "";
        list.insertAdjacentHTML("beforeend",
          '<article class="rep">' +
            '<div class="rep__head"><span class="rep__who">' + who + where + "</span>" +
            '<span class="rep__when">' + escapeHtml(when) + "</span></div>" +
            '<p class="rep__text">' + escapeHtml(item.message) + "</p>" +
          "</article>");
      });
    };

    if (!isReady()) {
      say("The comments server is not set up yet.", true);
    } else {
      say("Loading comments…");
      load()
        .then(show)
        .catch(function () {
          say("The comments could not be read. Reload the page to try again.", true);
        });
    }
  }
})();
