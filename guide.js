/* Btass · Hướng dẫn — drawer, scroll-spy, heading anchors, copy buttons, ⌘K search. */
(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  doc.querySelectorAll("[data-kbd]").forEach(function (k) { k.textContent = isMac ? "⌘ K" : "Ctrl K"; });

  /* ---------- Mobile drawer ---------- */
  var menuBtn = doc.querySelector(".menu-btn");
  function setDrawer(open) {
    root.classList.toggle("drawer-open", open);
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Đóng danh mục" : "Mở danh mục");
    }
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { setDrawer(!root.classList.contains("drawer-open")); });
  doc.querySelectorAll("[data-close-drawer]").forEach(function (el) { el.addEventListener("click", function () { setDrawer(false); }); });
  window.matchMedia("(min-width: 1024px)").addEventListener("change", function (e) { if (e.matches) setDrawer(false); });

  /* ---------- Heading anchors ---------- */
  doc.querySelectorAll(".prose h2[id]").forEach(function (h) {
    var a = doc.createElement("a");
    a.className = "heading-anchor";
    a.href = "#" + h.id;
    a.setAttribute("aria-label", "Liên kết tới mục này");
    a.textContent = "#";
    h.prepend(a);
  });

  /* ---------- Case view: a case card (index) shows only that case ----------
     Each case is an h2[id] followed by its section; the cards link to #id. The hash drives the view, so the browser
     Back button returns to the list. Without JS the page stays one long list. */
  var caseIds = Array.prototype.map.call(doc.querySelectorAll('.cards a.card[href^="#"]'), function (a) {
    return a.hash.slice(1);
  });
  var prose = doc.querySelector(".prose");
  if (caseIds.length && prose) {
    var backLink = function () {
      var a = doc.createElement("a");
      a.className = "case-back";
      a.href = "#truong-hop";
      a.textContent = "← Tất cả trường hợp";
      return a;
    };
    var backTop = backLink();
    var backBottom = backLink();
    backBottom.classList.add("case-back-bottom");
    var wasOn = false;
    var showCase = function () {
      var id = decodeURIComponent(location.hash.slice(1));
      var on = caseIds.indexOf(id) > -1;
      root.classList.toggle("case-view", on);
      prose.querySelectorAll(".case-on").forEach(function (el) { el.classList.remove("case-on"); });
      if (on) {
        var h = doc.getElementById(id);
        var box = h.nextElementSibling;
        h.classList.add("case-on");
        if (box && box.tagName === "SECTION") box.classList.add("case-on"); else box = h;
        h.before(backTop);
        box.after(backBottom);
        window.scrollTo(0, 0);
      } else {
        backTop.remove();
        backBottom.remove();
        // Leaving a case: the anchor was hidden when the browser tried to scroll, so scroll here.
        if (wasOn) {
          var target = (id && doc.getElementById(id)) || doc.getElementById("truong-hop");
          if (target) target.scrollIntoView();
        }
      }
      wasOn = on;
    };
    window.addEventListener("hashchange", showCase);
    showCase();
  }

  /* ---------- Scroll-spy for "Trên trang này" ---------- */
  var tocLinks = Array.prototype.slice.call(doc.querySelectorAll(".toc a"));
  if (tocLinks.length && "IntersectionObserver" in window) {
    var heads = tocLinks.map(function (a) { return doc.getElementById(a.hash.slice(1)); }).filter(Boolean);
    var visible = new Set();
    function mark(id) {
      tocLinks.forEach(function (a) { a.classList.toggle("active", a.hash === "#" + id); });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.isIntersecting ? visible.add(e.target) : visible.delete(e.target); });
      // At page bottom, last section wins.
      if (window.innerHeight + window.scrollY >= doc.body.scrollHeight - 4) return mark(heads[heads.length - 1].id);
      var top = heads.filter(function (h) { return visible.has(h); })[0];
      if (top) return mark(top.id);
      // Between headings: the last one above the viewport.
      var above = heads.filter(function (h) { return h.getBoundingClientRect().top < 120; });
      mark(above.length ? above[above.length - 1].id : "");
    }, { rootMargin: "-64px 0px -66% 0px" });
    heads.forEach(function (h) { io.observe(h); });
  }

  /* ---------- Copy buttons on message examples (a cell holding only <code>) ---------- */
  var ICON_COPY = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  var ICON_OK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
  doc.querySelectorAll(".prose td").forEach(function (td) {
    var code = td.querySelector("code");
    if (!code || td.children.length !== 1 || td.textContent.trim() !== code.textContent.trim()) return;
    td.classList.add("has-copy");
    var btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "copy-btn";
    btn.innerHTML = ICON_COPY;
    btn.setAttribute("aria-label", "Sao chép " + code.textContent);
    btn.addEventListener("click", function () {
      copyText(code.textContent).then(function () {
        btn.innerHTML = ICON_OK;
        btn.classList.add("done");
        setTimeout(function () { btn.innerHTML = ICON_COPY; btn.classList.remove("done"); }, 1400);
      });
    });
    td.appendChild(btn);
  });

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve) {
      var ta = doc.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      doc.body.appendChild(ta);
      ta.select();
      try { doc.execCommand("copy"); } catch (_) {}
      ta.remove();
      resolve();
    });
  }

  /* ---------- Search (⌘K / Ctrl K, or "/") ---------- */
  var INDEX = window.BTASS_INDEX || [];
  function fold(s) {
    return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  }
  INDEX.forEach(function (e) { e._t = fold(e.t); e._x = fold(e.x); e._p = fold(e.p); });

  var dialog, input, list, selected = 0, results = [], lastFocus;

  function build() {
    dialog = doc.createElement("div");
    dialog.className = "search-dialog";
    dialog.hidden = true;
    dialog.innerHTML =
      '<div class="search-panel" role="dialog" aria-modal="true" aria-label="Tìm trong hướng dẫn">' +
        '<div class="search-field"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>' +
        '<input type="text" placeholder="Tìm: dư chuẩn, tạo bot, tổng kết…" autocomplete="off" spellcheck="false" aria-controls="search-results" aria-autocomplete="list"><kbd>Esc</kbd></div>' +
        '<ul class="search-results" id="search-results" role="listbox"></ul>' +
        '<div class="search-hint"><span>↑ ↓ chọn</span><span>Enter mở</span><span>Esc đóng</span></div>' +
      "</div>";
    doc.body.appendChild(dialog);
    input = dialog.querySelector("input");
    list = dialog.querySelector(".search-results");
    dialog.addEventListener("mousedown", function (e) { if (e.target === dialog) close(); });
    input.addEventListener("input", run);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); select(selected + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); select(selected - 1); }
      else if (e.key === "Enter") { e.preventDefault(); var a = list.querySelector('[aria-selected="true"]'); if (a) go(a.getAttribute("href")); }
      else if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "Tab") { e.preventDefault(); }
    });
    list.addEventListener("mousemove", function (e) {
      var a = e.target.closest("a");
      if (a) select(+a.dataset.i, true);
    });
  }

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function highlight(text, terms) {
    // Highlight on the folded string, map positions back (NFD folding keeps 1:1 length for precomposed Vietnamese once NFC'd).
    var src = text.normalize("NFC"), f = fold(src);
    if (f.length !== src.length) return esc(src);
    var marks = [];
    terms.forEach(function (t) {
      var i = f.indexOf(t);
      if (i > -1) marks.push([i, i + t.length]);
    });
    if (!marks.length) return esc(src);
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var out = "", pos = 0;
    marks.forEach(function (m) {
      if (m[0] < pos) return;
      out += esc(src.slice(pos, m[0])) + "<mark>" + esc(src.slice(m[0], m[1])) + "</mark>";
      pos = m[1];
    });
    return out + esc(src.slice(pos));
  }

  function snippet(entry, terms) {
    var i = -1;
    terms.some(function (t) { i = entry._x.indexOf(t); return i > -1; });
    if (i < 0) return "";
    var start = Math.max(0, i - 30);
    return (start ? "…" : "") + entry.x.slice(start, start + 120);
  }

  function run() {
    var q = fold(input.value.trim());
    var terms = q.split(/\s+/).filter(Boolean);
    if (!terms.length) {
      results = INDEX.filter(function (e) { return e.u.indexOf("#") < 0; });
    } else {
      results = INDEX.map(function (e) {
        var score = 0;
        for (var k = 0; k < terms.length; k++) {
          var t = terms[k];
          if (e._t.indexOf(t) > -1) score += e._t.indexOf(t) === 0 ? 12 : 8;
          else if (e._p.indexOf(t) > -1) score += 4;
          else if (e._x.indexOf(t) > -1) score += 1;
          else return null;
        }
        return { e: e, s: score };
      }).filter(Boolean).sort(function (a, b) { return b.s - a.s; }).slice(0, 12).map(function (r) { return r.e; });
    }
    if (!results.length) {
      list.innerHTML = '<li class="search-empty">Không tìm thấy “' + esc(input.value.trim()) + "”.</li>";
      return;
    }
    list.innerHTML = results.map(function (e, i) {
      var meta = terms.length ? snippet(e, terms) : "";
      var isPage = e.u.indexOf("#") < 0;
      return '<li role="none"><a role="option" id="sr-' + i + '" data-i="' + i + '" href="' + e.u + '">' +
        '<span class="sr-title">' + highlight(e.t, terms) + "</span>" +
        '<span class="sr-meta">' + esc(isPage ? "Trang" : e.p) + (meta ? " · " + highlight(meta, terms) : "") + "</span></a></li>";
    }).join("");
    select(0);
  }

  function select(i, fromMouse) {
    var opts = list.querySelectorAll("a");
    if (!opts.length) return;
    selected = (i + opts.length) % opts.length;
    opts.forEach(function (a, k) { a.setAttribute("aria-selected", String(k === selected)); });
    input.setAttribute("aria-activedescendant", "sr-" + selected);
    if (!fromMouse) opts[selected].scrollIntoView({ block: "nearest" });
  }

  function go(href) {
    close();
    var here = location.pathname.split("/").pop() || "index.html";
    var parts = href.split("#");
    if (parts[0] === here && parts[1]) { location.hash = parts[1]; return; }
    location.href = href;
  }

  function open() {
    if (!dialog) build();
    lastFocus = doc.activeElement;
    setDrawer(false);
    dialog.hidden = false;
    root.style.overflow = "hidden";
    input.value = "";
    run();
    input.focus();
  }

  function close() {
    if (!dialog || dialog.hidden) return;
    dialog.hidden = true;
    root.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  doc.querySelectorAll("[data-search]").forEach(function (b) { b.addEventListener("click", open); });
  doc.addEventListener("keydown", function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(doc.activeElement.tagName);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dialog && !dialog.hidden ? close() : open(); }
    else if (e.key === "/" && !typing) { e.preventDefault(); open(); }
    else if (e.key === "Escape") { if (root.classList.contains("drawer-open")) setDrawer(false); }
  });
})();

/* Screenshots: tap to view large; Esc, the backdrop or ✕ closes. */
(function () {
  var doc = document;
  var shots = doc.querySelectorAll("figure.shot img");
  if (!shots.length) return;
  var layer = doc.createElement("div");
  layer.className = "shot-zoom";
  layer.hidden = true;
  layer.setAttribute("role", "dialog");
  layer.setAttribute("aria-modal", "true");
  layer.innerHTML = '<img alt=""><button type="button" aria-label="Đóng">✕</button>';
  doc.body.appendChild(layer);
  var big = layer.querySelector("img");
  var lastFocus = null;
  function close() {
    if (layer.hidden) return;
    layer.hidden = true;
    doc.documentElement.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  shots.forEach(function (img) {
    img.tabIndex = 0;
    function open() {
      lastFocus = img;
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      layer.hidden = false;
      doc.documentElement.style.overflow = "hidden";
      layer.querySelector("button").focus();
    }
    img.addEventListener("click", open);
    img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
  layer.addEventListener("click", close);
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
})();
