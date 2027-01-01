(function () {
  var filters = document.querySelectorAll("[data-faq-filter]");
  var groups = document.querySelectorAll("[data-faq-group]");
  var items = document.querySelectorAll(".faq-item");

  filters.forEach(function (button) {
    button.addEventListener("click", function () {
      var key = button.getAttribute("data-faq-filter");
      filters.forEach(function (el) { el.classList.toggle("on", el === button); });
      groups.forEach(function (group) {
        var show = key === "all" || group.getAttribute("data-faq-group") === key;
        group.hidden = !show;
      });
    });
  });

  items.forEach(function (item) {
    var trigger = item.querySelector(".q");
    if (!trigger) return;
    trigger.addEventListener("click", function () {
      var open = item.classList.contains("open");
      items.forEach(function (other) { other.classList.remove("open"); });
      if (!open) item.classList.add("open");
    });
  });

  function makeToggle(extraClass) {
    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = extraClass ? "menu-toggle " + extraClass : "menu-toggle";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    toggle.innerHTML = '<span class="menu-toggle-bars" aria-hidden="true"></span><span class="menu-toggle-text">Menu</span>';
    return toggle;
  }

  function makeBackdrop(className) {
    var backdrop = document.createElement("div");
    backdrop.className = className;
    backdrop.hidden = true;
    return backdrop;
  }

  function wireToggle(toggle, isOpen, setOpen) {
    toggle.addEventListener("click", function (event) {
      event.preventDefault();
      setOpen(!isOpen());
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !event.defaultPrevented) setOpen(false);
    });
  }

  function isOwnerDesk(node) {
    if (!node || !node.getAttribute) return false;
    return node.getAttribute("data-owner-desk") != null;
  }


  // Signed-in side menu is an accordion. On load, only the category headers show, all collapsed.
  // A header opens its items and closes the other groups. Tap the header again to close it.
  // The group for the current page is marked, not opened, so the full header list stays on screen.
  // Help & account catches anything unlisted. Nothing sits loose above the headers.
  var SIDE_GROUPS = [
    { id: "profile", label: "My profile", main: ["artists", "research", "epk", "ar"], more: ["destination", "roadmap", "my-roadmap", "already-released", "release-week"] },
    { id: "write", label: "Create", main: ["upload", "releases", "song-lab", "cover-art", "copyright", "publishing-register", "publishing"], more: [] },
    { id: "money", label: "Money", main: ["earnings", "payouts", "analytics", "charts"], more: ["royalties"] },
    { id: "contracts", label: "Contracts", main: ["contracts", "contracts-review", "contracts-fix", "contracts-create", "splits", "split-sheet", "split-sheets"], more: ["contracts-sub"] },
    { id: "grow", label: "Grow", main: ["boosts", "boost", "billboards"], more: [] },
    { id: "account", label: "Help & account", main: ["settings", "problem", "plai-talk"], more: ["plai-text", "faq", "how", "blog", "guide"], rest: true }
  ];
  // Reached from inside Song Lab or retired from the signed-in menu. The pages stay.
  var SIDE_DROP = ["make-human", "battle", "battle-bot", "persona", "profile", "pricing", "song-helper", "song-helper-v3", "style-generator", "prompt-generator", "spark"];
  function sideKey(href) {
    var h = String(href || "").trim();
    if (/#pricing$/.test(h)) return { file: "pricing", key: "pricing" };
    var path = h.split("#")[0];
    var q = path.indexOf("?") === -1 ? "" : path.slice(path.indexOf("?"));
    path = path.split("?")[0].replace(/^\.?\//, "").replace(/\.html$/, "").replace(/\/$/, "");
    return { file: path.split("/")[0] || "dashboard", key: (path || "dashboard") + q };
  }
  function sideItemKey(node) {
    if (node.hasAttribute("data-plai-talk")) return "plai-talk";
    if (node.hasAttribute("data-plai-text")) return "plai-text";
    if (node.classList.contains("side-problem")) return "problem";
    var k = sideKey(node.getAttribute("href") || "");
    if (k.file === "contracts" && /^contracts\/(review|fix|create)$/.test(k.key)) return k.key.replace("/", "-");
    if (k.file === "contracts" && k.key !== "contracts") return "contracts-sub";
    return k.file;
  }
  function appendSideGroup(nav, g, main, more, lead) {
    lead = lead || [];
    var items = lead.concat(main, more);
    if (!items.length) return;
    var head = document.createElement("button");
    head.type = "button";
    head.className = "side-label side-group-toggle";
    head.id = "side-group-" + g.id;
    head.setAttribute("data-side-group", g.id);
    head.setAttribute("aria-controls", "side-panel-" + g.id);
    head.setAttribute("aria-expanded", "false");
    head.innerHTML = '<span class="side-group-name"></span><span class="side-group-chevron" aria-hidden="true"></span>';
    head.querySelector(".side-group-name").textContent = g.label;
    nav.appendChild(head);
    var box = document.createElement("div");
    box.className = "side-more-list side-group-panel";
    box.id = "side-panel-" + g.id;
    box.hidden = true;
    box.setAttribute("role", "group");
    box.setAttribute("aria-labelledby", head.id);
    lead.forEach(function (n) { n.classList.add("side-lead"); box.appendChild(n); });
    main.forEach(function (n) { box.appendChild(n); });
    more.forEach(function (n) { box.appendChild(n); });
    nav.appendChild(box);
    var here = items.some(function (n) {
      return n.classList.contains("on") || n.classList.contains("active") || n.getAttribute("aria-current") === "page";
    });
    if (here) {
      head.classList.add("is-current");
      var name = head.querySelector(".side-group-name");
      if (name) name.style.color = "#F5C542";
    }
  }
  function wireSideAccordion(nav) {
    function headers() {
      return Array.prototype.filter.call(nav.querySelectorAll(".side-group-toggle"), function (head) {
        return head.getAttribute("aria-controls");
      });
    }
    function apply(head, open) {
      var box = document.getElementById(head.getAttribute("aria-controls"));
      if (!box) return;
      box.hidden = !open;
      box.style.display = open ? "flex" : "none";
      head.setAttribute("aria-expanded", open ? "true" : "false");
      head.classList.toggle("is-open", !!open);
    }
    function setOpen(head, open) {
      if (open) {
        Array.prototype.forEach.call(headers(), function (other) {
          if (other !== head) apply(other, false);
        });
      }
      apply(head, open);
    }
    Array.prototype.forEach.call(headers(), function (head) {
      head.addEventListener("click", function (event) {
        event.preventDefault();
        setOpen(head, head.getAttribute("aria-expanded") !== "true");
      });
      head.addEventListener("keydown", function (event) {
        var list = headers();
        var i = Array.prototype.indexOf.call(list, head);
        var next = null;
        if (event.key === "ArrowDown") next = list[i + 1] || list[0];
        else if (event.key === "ArrowUp") next = list[i - 1] || list[list.length - 1];
        else if (event.key === "Home") next = list[0];
        else if (event.key === "End") next = list[list.length - 1];
        else if (event.key === "Escape" && head.getAttribute("aria-expanded") === "true") {
          event.preventDefault();
          event.stopPropagation();
          setOpen(head, false);
          return;
        }
        if (!next || next === head) return;
        event.preventDefault();
        next.focus();
      });
    });
  }
  function sortByList(items, list) {
    return items.map(function (n, i) { var r = list.indexOf(sideItemKey(n)); return { n: n, r: r === -1 ? 999 + i : r }; })
      .sort(function (x, y) { return x.r - y.r; }).map(function (x) { return x.n; });
  }

  var CREATE_TOOL_LINKS = [
    { href: "/song-lab", label: "Song Lab", group: "song-lab" },
    { href: "/cover-art", label: "Cover Art", group: "cover-art" }
  ];
  var DASHBOARD_MENU_LINKS = [
    { href: "/song-lab", label: "Song Lab" },
    { href: "/cover-art", label: "Cover Art" },
    { href: "/copyright", label: "Copyright & Publishing" },
    { href: "publishing-register.html", label: "Publishing setup", publishing: true },
    { href: "/contracts", label: "Contracts hub" },
    { href: "/contracts/review", label: "Review mine" },
    { href: "/contracts/fix", label: "Fix mine" },
    { href: "/contracts/create", label: "Create mine" },
    { href: "splits.html", label: "Split sheets" },
    { href: "boosts.html", label: "Boosts" },
    { href: "billboards.html", label: "Billboards" },
    { href: "/charts", label: "SIQA Charts", siqa: true }
  ];
  function hrefMatches(href, target) {
    var a = String(href || "").split("#")[0].split("?")[0].replace(/^\.\//, "");
    var b = String(target || "").split("#")[0].split("?")[0].replace(/^\.\//, "");
    if (a === b) return true;
    var aFile = a.replace(/^\//, "").replace(/\.html$/, "");
    var bFile = b.replace(/^\//, "").replace(/\.html$/, "");
    return aFile === bFile;
  }
  function ensureCreateToolAnchors(nav) {
    if (!nav) return;
    CREATE_TOOL_LINKS.forEach(function (item) {
      var found = null;
      Array.prototype.forEach.call(nav.querySelectorAll("a"), function (anchor) {
        if (found) return;
        if (hrefMatches(anchor.getAttribute("href") || "", item.href)) found = anchor;
      });
      if (found) {
        found.textContent = item.label;
        return;
      }
      var anchor = document.createElement("a");
      anchor.setAttribute("href", item.href);
      anchor.href = item.href;
      anchor.textContent = item.label;
      nav.appendChild(anchor);
    });
  }
  function ensureDashboardMenuLinks(nav) {
    if (!nav) return;
    DASHBOARD_MENU_LINKS.forEach(function (item) {
      var found = null;
      Array.prototype.forEach.call(nav.querySelectorAll("a"), function (anchor) {
        if (found) return;
        if (hrefMatches(anchor.getAttribute("href") || "", item.href)) found = anchor;
      });
      if (found) {
        if (item.publishing) found.setAttribute("data-publishing-register", "");
        if (item.label === "Publishing setup" || item.label === "Copyright & Publishing" || item.label === "Contracts hub") {
          found.textContent = item.label;
        }
        return;
      }
      var anchor = document.createElement("a");
      anchor.setAttribute("href", item.href);
      anchor.href = item.href;
      anchor.textContent = item.label;
      if (item.publishing) anchor.setAttribute("data-publishing-register", "");
      if (item.siqa) {
        anchor.className = "nav-siqa";
        anchor.setAttribute("style", "color:#F3CB47");
      }
      nav.appendChild(anchor);
    });
  }
  function organizeSideNav(side) {
    var nav = side && side.querySelector(".side-nav");
    if (!nav || nav.getAttribute("data-side-organized") === "1") return;
    ensureCreateToolAnchors(nav);
    ensureDashboardMenuLinks(nav);
    var seenKey = {}, seenLabel = {}, items = [];
    Array.prototype.slice.call(nav.children).forEach(function (node) {
      if (node.tagName === "P") { if (node.parentNode) node.parentNode.removeChild(node); return; }
      var list = (node.tagName === "A" || node.tagName === "BUTTON") ? [node] : Array.prototype.slice.call(node.querySelectorAll("a, button"));
      if (node.parentNode) node.parentNode.removeChild(node);
      list.forEach(function (a) {
        if (a.tagName === "BUTTON") { items.push(a); return; }
        var href = a.getAttribute("href") || "";
        var label = linkText(a).toLowerCase();
        var k = sideKey(href);
        if (k.file === "upload" || a.hasAttribute("data-new-release")) return;
        if (k.file === "pricing" || label === "pricing" || label === "persona" || label === "all free") return;
        if (seenKey[k.key] || seenLabel[label]) return;
        seenKey[k.key] = true; seenLabel[label] = true;
        a.classList.remove("side-action");
        a.removeAttribute("style");
        items.push(a);
      });
    });
    var buckets = {};
    SIDE_GROUPS.forEach(function (g) { buckets[g.id] = { lead: [], main: [], more: [] }; });
    items.forEach(function (a) {
      var key = sideItemKey(a), placed = false;
      if (SIDE_DROP.indexOf(key) !== -1) return;
      SIDE_GROUPS.forEach(function (g) {
        if (placed) return;
        var where = (g.lead || []).indexOf(key) !== -1 ? "lead" : g.main.indexOf(key) !== -1 ? "main" : g.more.indexOf(key) !== -1 ? "more" : "";
        if (!where) return;
        buckets[g.id][where].push(a); placed = true;
      });
      if (!placed) buckets.account.more.push(a);
    });
    var submit = document.createElement("a");
    submit.className = "side-action side-submit";
    submit.setAttribute("href", "upload.html");
    submit.setAttribute("data-new-release", "");
    submit.setAttribute("data-signed-in-upload", "");
    submit.textContent = "Submit a release";
    if (/^(upload|attest|review|split-sheet)$/.test(sideKey((window.location && window.location.pathname) || "").file)) submit.classList.add("on");
    buckets.write.main.push(submit);
    buckets.write.main.forEach(function (a) {
      var key = sideItemKey(a);
      if (key === "publishing-register" || key === "publishing") a.textContent = "Publishing setup";
      if (key === "copyright") a.textContent = "Copyright & Publishing";
    });
    buckets.contracts.main.forEach(function (a) {
      if (sideItemKey(a) === "contracts") a.textContent = "Contracts hub";
    });
    SIDE_GROUPS.forEach(function (g) {
      var b = buckets[g.id];
      appendSideGroup(nav, g, sortByList(b.main, g.main), sortByList(b.more, g.more), b.lead);
    });
    wireSideAccordion(nav);
    nav.style.paddingBottom = "8px";
    nav.setAttribute("data-side-organized", "1");
    nav.setAttribute("data-side-accordion", "1");
  }

  function setupAppMenu() {
    var app = document.body;
    if (!app || (!app.classList.contains("app") && !app.classList.contains("flow-menu"))) return;
    var side = app.querySelector(".side");
    var topbar = app.querySelector(".topbar") || app.querySelector("body > .flow-top");
    if (!side || !topbar) return;

    if (!side.id) side.id = "app-menu";

    var page = "";
    try {
      page = String((window.location && window.location.pathname) || "").split("/").pop();
    } catch (err) {}
    if (page === "publishing-register.html" || page === "publishing.html") {
      side.querySelectorAll("[data-publishing-register]").forEach(function (el) {
        el.classList.add("on");
      });
    }
    if (!isOwnerDesk(app) && !isOwnerDesk(side)) {
      setupAppBlogLink(side);
      setupResearchLink(side);
      ensureSignedInRoadmap(side);
      ensureWhatsNewSide(side);
      ensureContractsSide(side);
    }
    markRoadmapLink(side.querySelector(".side-nav"));
    if (!isOwnerDesk(app) && !isOwnerDesk(side)) organizeSideNav(side);
    side.classList.add("side-fresh");

    var toggle = topbar.querySelector(".menu-toggle");
    if (!toggle) {
      toggle = makeToggle();
      toggle.setAttribute("aria-controls", side.id);
      topbar.insertBefore(toggle, topbar.firstChild);
    }

    if (!topbar.querySelector(".logo")) {
      var brand = document.createElement("a");
      brand.className = "logo mobile-only-logo";
      brand.href = brandHomeHref(isSignedInPublic());
      brand.setAttribute("aria-label", "PLAIGROUND");
      brand.innerHTML = '<img src="assets/plaiground-logo.png" alt="PLAIGROUND" />';
      topbar.insertBefore(brand, toggle.nextSibling);
    }

    var backdrop = app.querySelector(".app-nav-backdrop");
    if (!backdrop) {
      backdrop = makeBackdrop("app-nav-backdrop");
      app.insertBefore(backdrop, app.firstChild);
    }

    function wide() {
      return !!(window.matchMedia && window.matchMedia("(min-width: 981px)").matches) && !app.classList.contains("flow-menu");
    }
    function isOpen() {
      if (wide()) return !app.classList.contains("side-collapsed");
      return app.classList.contains("nav-open");
    }

    function setOpen(open) {
      if (wide()) {
        app.classList.toggle("side-collapsed", !open);
        app.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "Hide menu" : "Open menu");
        backdrop.hidden = true;
        return;
      }
      app.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      backdrop.hidden = !open;
    }

    if (wide()) toggle.setAttribute("aria-expanded", "true");
    wireToggle(toggle, isOpen, setOpen);
    backdrop.addEventListener("click", function () { setOpen(false); });
    side.querySelectorAll("a, [data-plai-talk], [data-plai-text]").forEach(function (link) {
      link.addEventListener("click", function () { if (!wide()) setOpen(false); });
    });
  }

  // Release flow pages (upload, attest, splits, review, submitted) have no sidebar.
  // They read the link list straight from settings.html (one source), then reuse the
  // same organizer and setupAppMenu. The short list below is only an offline fallback.
  var FLOW_SIDE_FALLBACK =
    '<a href="releases.html">Releases</a>' +
    '<a href="splits.html">Split sheets</a>' +
    '<a href="earnings.html">Earnings</a>' +
    '<a href="settings.html">Settings</a>' +
    '<a href="faq.html">FAQ</a>';
  function setupFlowMenu() {
    var body = document.body;
    var top = body && document.querySelector("body > .flow-top");
    if (!top || body.classList.contains("app") || body.classList.contains("flow-menu") || document.querySelector(".side")) return;
    function build(navHtml) {
      if (body.classList.contains("flow-menu")) return;
      var side = document.createElement("aside");
      side.className = "side flow-side";
      side.id = "app-menu";
      side.innerHTML = '<a class="logo" href="dashboard.html"><img src="assets/plaiground-logo.png" alt="PLAIGROUND" /></a><nav class="side-nav" aria-label="Menu"></nav>';
      var nav = side.querySelector(".side-nav");
      nav.innerHTML = navHtml;
      Array.prototype.forEach.call(nav.querySelectorAll(".on, .active"), function (el) { el.classList.remove("on", "active"); });
      body.insertBefore(side, body.firstChild);
      body.classList.add("flow-menu");
      setupAppMenu();
    }
    if (!window.fetch || !window.DOMParser) { build(FLOW_SIDE_FALLBACK); return; }
    window.fetch("settings.html", { credentials: "same-origin" })
      .then(function (res) { if (!res.ok) throw new Error("menu"); return res.text(); })
      .then(function (html) {
        var doc = new window.DOMParser().parseFromString(html, "text/html");
        var src = doc.querySelector(".side .side-nav");
        build(src && src.innerHTML.trim() ? src.innerHTML : FLOW_SIDE_FALLBACK);
      })
      .catch(function () { build(FLOW_SIDE_FALLBACK); });
  }

  function setupPublicMenu() {
    var header = document.querySelector("header.nav");
    if (!header || document.body.classList.contains("app")) return;
    header.classList.add("is-public-bar");
    var inner = header.querySelector(".nav-inner");
    var links = header.querySelector(".nav-links");
    var actions = header.querySelector(".nav-actions");
    if (!inner || (!links && !actions)) return;
    var join = actions && actions.querySelector("a");
    var homeV4 = document.body && document.body.classList.contains("home-v4");
    if (!homeV4 && join && /signup\.html/.test(join.getAttribute("href") || "")) {
      join.className = "btn btn-gold btn-sm";
      join.textContent = "Join free";
    }

    var drawer = inner.querySelector(".nav-drawer");
    if (!drawer) {
      drawer = document.createElement("div");
      drawer.className = "nav-drawer";
      if (links) drawer.appendChild(links);
      if (actions) drawer.appendChild(actions);
      inner.appendChild(drawer);
    }

    var toggle = inner.querySelector(".menu-toggle");
    drawer.id = drawer.id || "public-menu";
    if (!toggle) {
      toggle = makeToggle("public-menu-toggle");
    }
    if (!toggle.getAttribute("aria-controls")) {
      toggle.setAttribute("aria-controls", drawer.id);
    }
    setupPublicHeaderLogin(header, inner, drawer, toggle);

    var backdrop = header.querySelector(".public-nav-backdrop");
    if (!backdrop) {
      backdrop = makeBackdrop("public-nav-backdrop");
      header.appendChild(backdrop);
    }

    setupPublicNavSections(links);
    setupPublicPlansMenu(links);
    setupPublicBlogLink(links);
    setupPublicFooter();

    function isOpen() {
      return header.classList.contains("nav-open");
    }

    function setOpen(open) {
      header.classList.toggle("nav-open", open);
      document.body.classList.toggle("public-nav-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      backdrop.hidden = !open;
      if (!open && links) {
        links.querySelectorAll(".nav-item.has-submenu.open").forEach(function (item) {
          setSubmenuOpen(item, false);
        });
      }
    }

    wireToggle(toggle, isOpen, setOpen);
    backdrop.addEventListener("click", function () { setOpen(false); });
    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { setOpen(false); });
    });
  }

  function isSignedInPublic() {
    var api = window.PlaigroundMembership;
    return !!(api && typeof api.isSignedIn === "function" && api.isSignedIn());
  }

  function pointSongLabEntries() {
    if (!isSignedInPublic() || !document.querySelectorAll) return;
    Array.prototype.forEach.call(document.querySelectorAll("a[href]"), function (anchor) {
      var href = String(anchor.getAttribute("href") || "");
      var path = href.split("?")[0].split("#")[0];
      var label = String(anchor.textContent || "").replace(/\s+/g, " ").trim();
      if (label !== "Song Lab") return;
      if (path !== "/song-helper" && path !== "song-helper" && path !== "song-helper.html") return;
      anchor.setAttribute("href", "/song-lab");
    });
  }

  function rootPageHref(href, fallback) {
    var raw = String(href || fallback || "").trim();
    if (!raw) return fallback || "/";
    if (raw.charAt(0) === "/" || /^(https?:|mailto:|tel:)/i.test(raw)) return raw;
    return "/" + raw.replace(/^\.\//, "");
  }

  function brandHomeHref(signedIn) {
    if (!signedIn) return "/index.html";
    var api = window.PlaigroundMembership;
    if (api && typeof api.signedInHome === "function") return rootPageHref(api.signedInHome(), "/dashboard.html");
    return "/dashboard.html";
  }

  function eachHeaderBrandLogo(fn) {
    var header = document.querySelector("header.nav");
    var side = document.querySelector(".side");
    var topbar = document.querySelector(".topbar");
    [header, side, topbar].forEach(function (root) {
      if (!root) return;
      root.querySelectorAll(".logo").forEach(fn);
    });
  }

  function goBrandHome(event) {
    if (event && typeof event.preventDefault === "function") event.preventDefault();
    var href = brandHomeHref(isSignedInPublic());
    try {
      window.location.href = href;
    } catch (err) {}
  }

  function wireBrandLogo(logo) {
    if (!logo || logo.tagName !== "A" || logo.getAttribute("data-brand-home") === "1") return;
    logo.setAttribute("data-brand-home", "1");
    if (!logo.getAttribute("aria-label")) logo.setAttribute("aria-label", "PLAIGROUND");
    logo.addEventListener("click", goBrandHome);
  }

  function setupBrandLogos() {
    function sync() {
      var href = brandHomeHref(isSignedInPublic());
      eachHeaderBrandLogo(function (logo) {
        wireBrandLogo(logo);
        logo.setAttribute("href", href);
        logo.href = href;
      });
    }
    sync();
    var api = window.PlaigroundMembership;
    if (api && typeof api.whenReady === "function") api.whenReady(sync);
  }

  function existingPublicLogin(header) {
    return header.querySelector(".public-header-login") ||
      header.querySelector(".nav-actions a.login") ||
      header.querySelector("a.login[href]");
  }

  function makePublicLogin() {
    var login = document.createElement("a");
    login.className = "login public-header-login";
    login.href = "/login.html";
    login.textContent = "Log in";
    return login;
  }

  function setupPublicHeaderLogin(header, inner, drawer, toggle) {
    var tools = inner.querySelector(".public-header-tools");
    if (!tools) {
      tools = document.createElement("div");
      tools.className = "public-header-tools";
    }

    var login = existingPublicLogin(header);
    if (login) {
      login.classList.add("public-header-login");
      login.setAttribute("href", "/login.html");
      login.href = "/login.html";
    } else {
      login = makePublicLogin();
    }

    header.querySelectorAll("a.login").forEach(function (el) {
      if (el !== login && el.parentNode) el.parentNode.removeChild(el);
    });

    if (login.parentNode !== tools) tools.appendChild(login);
    if (toggle && toggle.parentNode !== tools) tools.appendChild(toggle);
    if (tools.parentNode !== inner) inner.insertBefore(tools, drawer);

    var account = tools.querySelector(".public-header-account");
    if (!account) {
      account = document.createElement("a");
      account.className = "public-header-account";
      account.href = "/settings.html";
      account.textContent = "Account";
      account.hidden = true;
      tools.insertBefore(account, login);
    }
    function syncSignedIn() {
      var signedIn = isSignedInPublic();
      login.hidden = !!signedIn;
      account.hidden = !signedIn;
      pointSongLabEntries();
      // Starter credits copy is only for signed-out visitors.
      document.querySelectorAll("[data-starter-cta]").forEach(function (el) { el.hidden = !!signedIn; });
      tools.classList.toggle("is-signed-in", signedIn);
    }
    syncSignedIn();
    var api = window.PlaigroundMembership;
    if (api && typeof api.whenReady === "function") api.whenReady(syncSignedIn);
  }

  function hrefFile(href) {
    if (!href) return "";
    var path = href.split("?")[0].split("#")[0];
    var parts = path.split("/");
    return parts[parts.length - 1] || "";
  }

  function setSubmenuOpen(item, open) {
    if (!item) return;
    var chevron = item.querySelector(".nav-submenu-toggle");
    item.classList.toggle("open", open);
    if (chevron) {
      chevron.setAttribute("aria-expanded", open ? "true" : "false");
      chevron.setAttribute("aria-label", open ? "Hide menu" : "Show menu");
    }
  }

  function wirePlansSubmenu(item) {
    if (!item || item.getAttribute("data-submenu-wired") === "1") return;
    var chevron = item.querySelector(".nav-submenu-toggle");
    if (!chevron) return;
    item.setAttribute("data-submenu-wired", "1");
    chevron.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      setSubmenuOpen(item, !item.classList.contains("open"));
    });
    document.addEventListener("click", function (event) {
      if (!item.contains(event.target)) setSubmenuOpen(item, false);
    });
  }

  function isBlogHref(href) {
    var file = hrefFile(href);
    return file === "blog.html" || file === "blog" || file === "/blog";
  }

  function isBlogPage() {
    var page = hrefFile((window.location && window.location.pathname) || "");
    return page === "blog.html" || page.indexOf("blog-") === 0 || page === "blog";
  }

  function linkText(el) {
    return String((el && el.textContent) || "").replace(/\s+/g, " ").trim();
  }

  function findNavSiqa(root) {
    if (!root || !root.querySelectorAll) return null;
    var links = root.querySelectorAll("a[href]");
    var i;
    var el;
    var href;
    var file;
    var text;
    for (i = 0; i < links.length; i += 1) {
      el = links[i];
      if (el.classList && el.classList.contains("nav-siqa")) return el;
    }
    for (i = 0; i < links.length; i += 1) {
      el = links[i];
      href = el.getAttribute("href") || "";
      file = hrefFile(href);
      if (file === "charts" || file === "charts.html" || href === "/charts" || href === "/charts.html") return el;
    }
    for (i = 0; i < links.length; i += 1) {
      el = links[i];
      text = linkText(el);
      if (/SIQA/i.test(text)) return el;
    }
    return null;
  }

  function findNavBlog(root) {
    if (!root || !root.querySelectorAll) return null;
    var links = root.querySelectorAll("a[href]");
    var i;
    var el;
    var href;
    var file;
    var text;
    for (i = 0; i < links.length; i += 1) {
      el = links[i];
      href = el.getAttribute("href") || "";
      file = hrefFile(href);
      if (isBlogHref(href) || file === "blog.html" || file === "blog") return el;
    }
    for (i = 0; i < links.length; i += 1) {
      el = links[i];
      text = linkText(el);
      if (text === "Blog") return el;
    }
    return null;
  }

  function publicPathBits() {
    var path = "";
    try { path = String((window.location && window.location.pathname) || ""); } catch (err) {}
    return path.split("/").filter(Boolean);
  }

  function needsRootPublicHref() {
    return publicPathBits().length > 1;
  }

  function rootifyPublicHref(href) {
    var raw = String(href || "");
    if (!raw || raw.charAt(0) === "/" || raw.charAt(0) === "#" || /^(https?:|mailto:|tel:)/i.test(raw)) return raw;
    if (!needsRootPublicHref()) return raw;
    return "/" + raw.replace(/^\.\//, "");
  }

  function ensureAnchorText(el, text) {
    if (!el || !text) return;
    if (el.children && el.children.length) return;
    if (String(el.textContent || "").replace(/\s+/g, " ").trim()) return;
    el.textContent = text;
  }

  function takeAnchor(map, key, href, text, className) {
    var node = map[key];
    if (!node) {
      node = document.createElement("a");
      node.setAttribute("href", href);
      node.href = href;
      node.textContent = text;
      if (className) {
        className.split(/\s+/).forEach(function (name) {
          if (name) node.classList.add(name);
        });
      }
      map[key] = node;
    } else if (needsRootPublicHref()) {
      var next = rootifyPublicHref(node.getAttribute("href") || href);
      node.setAttribute("href", next);
      node.href = next;
    }
    ensureAnchorText(node, text);
    return node;
  }

  function publicNavKey(el) {
    if (!el || el.tagName !== "A") return "";
    var href = el.getAttribute("href") || "";
    var file = hrefFile(href);
    var text = linkText(el);
    if (file === "how-it-works.html") return "how";
    if (href.indexOf("#pricing") !== -1) return "plans";
    if (file === "basic.html") return "basic";
    if (file === "creator.html") return "creator";
    if (file === "pro.html") return "pro";
    if (file === "ar.html" || file === "ar") return "ar";
    if (file === "epk.html" || file === "epk") return "epk";
    if (file === "royalties.html" || /how you get paid|^royalties$/i.test(text)) return "paid";
    if (file === "transparency.html") return "transparency";
    if (file === "faq.html") return "faq";
    if (el.classList && el.classList.contains("nav-siqa")) return "charts";
    if (file === "charts" || file === "charts.html" || href === "/charts" || href === "/charts.html") return "charts";
    if (isBlogHref(href) || text === "Blog") return "blog";
    if (file === "destination" || file === "destination.html" || href === "/destination" || href === "/destination/" || text === "Roadmap") return "roadmap";
    return "";
  }

  function isRoadmapHref(href) {
    var raw = String(href || "");
    var file = hrefFile(raw);
    return file === "destination" || file === "destination.html" || raw === "/destination" || raw === "/destination/";
  }

  function navGroupOf(anchor) {
    var node = anchor;
    while (node && node !== document.body) {
      if (node.classList && node.classList.contains("nav-group")) return node;
      node = node.parentNode;
    }
    return null;
  }

  function makeRoadmapGroup(link) {
    var group = document.createElement("div");
    group.className = "nav-group nav-group-link";
    group.setAttribute("data-nav-group", "roadmap");
    if (link) group.appendChild(link);
    return group;
  }

  function ensurePublicRoadmap(links) {
    if (!links || !links.querySelectorAll || links.getAttribute("data-home-groups") === "1") return;
    var existing = null;
    Array.prototype.forEach.call(links.querySelectorAll("a"), function (anchor) {
      if (existing) return;
      if (isRoadmapHref(anchor.getAttribute("href") || "") || linkText(anchor) === "Roadmap") existing = anchor;
    });
    var node;
    if (existing) {
      node = navGroupOf(existing) || existing;
      markPublicCurrent(existing, "roadmap");
    } else {
      var link = document.createElement("a");
      link.setAttribute("href", "/destination");
      link.href = "/destination";
      link.textContent = "Roadmap";
      markPublicCurrent(link, "roadmap");
      node = makeRoadmapGroup(link);
    }
    if (links.firstElementChild !== node) links.insertBefore(node, links.firstElementChild);
  }

  function markPublicCurrent(el, key) {
    if (!el || !el.classList) return;
    var file = hrefFile((window.location && window.location.pathname) || "");
    var on = false;
    if (key === "blog" && isBlogPage()) on = true;
    if (key === "charts" && (file === "charts" || file.indexOf("charts") === 0)) on = true;
    if (key === "how" && file === "how-it-works.html") on = true;
    if (key === "faq" && file === "faq.html") on = true;
    if (key === "paid" && file === "royalties.html") on = true;
    if (key === "ar" && (file === "ar.html" || file === "ar")) on = true;
    if (key === "epk" && (file === "epk.html" || file === "epk")) on = true;
    if (key === "transparency" && file === "transparency.html") on = true;
    if (key === "basic" && file === "basic.html") on = true;
    if (key === "creator" && file === "creator.html") on = true;
    if (key === "pro" && file === "pro.html") on = true;
    if (key === "roadmap" && (file === "destination" || file === "destination.html")) on = true;
    if (on) el.classList.add("active");
  }

  function makeNavGroup(id, label) {
    var group = document.createElement("div");
    group.className = "nav-group";
    group.setAttribute("data-nav-group", id);
    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "nav-group-toggle";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "nav-group-" + id);
    toggle.textContent = label;
    var menu = document.createElement("div");
    menu.className = "nav-group-menu";
    menu.id = "nav-group-" + id;
    group.appendChild(toggle);
    group.appendChild(menu);
    return group;
  }

  function makeNavLinkGroup(id, label, link) {
    var group = document.createElement("div");
    group.className = "nav-group nav-group-link";
    group.setAttribute("data-nav-group", id);
    var lab = document.createElement("span");
    lab.className = "nav-group-label";
    lab.textContent = label;
    group.appendChild(lab);
    if (link) group.appendChild(link);
    return group;
  }

  function wireNavGroup(group) {
    if (!group || group.getAttribute("data-group-wired") === "1") return;
    var toggle = group.querySelector(".nav-group-toggle");
    if (!toggle) return;
    group.setAttribute("data-group-wired", "1");
    toggle.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      var open = !group.classList.contains("open");
      var root = group.parentNode;
      if (root && root.querySelectorAll) {
        Array.prototype.forEach.call(root.querySelectorAll(".nav-group.open"), function (other) {
          if (other === group) return;
          other.classList.remove("open");
          var otherToggle = other.querySelector(".nav-group-toggle");
          if (otherToggle) otherToggle.setAttribute("aria-expanded", "false");
        });
      }
      group.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function wirePublicNavGroups(links) {
    if (!links || !links.querySelectorAll) return;
    Array.prototype.forEach.call(links.querySelectorAll(".nav-group"), function (group) {
      wireNavGroup(group);
    });
    var host = document.body || document.documentElement;
    if (!host || host.getAttribute("data-nav-groups-wired") === "1") return;
    host.setAttribute("data-nav-groups-wired", "1");
    document.addEventListener("click", function (event) {
      var header = document.querySelector("header.nav");
      if (!header || !header.querySelectorAll) return;
      Array.prototype.forEach.call(header.querySelectorAll(".nav-group.open"), function (group) {
        if (group.contains && group.contains(event.target)) return;
        group.classList.remove("open");
        var toggle = group.querySelector(".nav-group-toggle");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  function foldPublicPlanHeroes(links) {
    if (!links || !links.querySelector) return;
    var item = links.querySelector(".nav-item.has-submenu");
    if (!item || !item.parentNode) return;
    var pricing = item.querySelector('a[href*="#pricing"]') || item.querySelector("a");
    if (pricing) item.parentNode.insertBefore(pricing, item);
    item.parentNode.removeChild(item);
  }

  var CONTRACT_MENU = [
    { href: "/contracts/review", label: "Review mine" },
    { href: "/contracts/fix", label: "Fix mine" },
    { href: "/contracts/create", label: "Create mine" },
    { href: "/contracts?lane=human", label: "Human library" },
    { href: "/contracts?lane=ai", label: "AI library" }
  ];

  var WHATS_NEW_LINKS = [
    { href: "/contracts", label: "Contracts" },
    { href: "/song-lab", label: "Song Lab" },
    { href: "/cover-art", label: "Cover Art" },
    { href: "/copyright", label: "Copyright & publishing" },
    { href: "/qualify", label: "Is my song ready?" },
    { href: "/claim", label: "Claim my human parts" },
    { href: "/make-human", label: "Make it human" },
    { href: "/destination", label: "Route map" },
    { href: "/guide", label: "Guide" },
    { href: "/spark", label: "What's hot" },
    { href: "/battle", label: "Battle" }
  ];

  function whatsNewCurrent(href) {
    var file = hrefFile((window.location && window.location.pathname) || "");
    var target = String(href || "").replace(/^\//, "");
    return file === target || file === target + ".html";
  }

  function ensureWhatsNewPublic(links) {
    if (!links || !links.querySelector || links.getAttribute("data-home-groups") === "1") return;
    if (!links.querySelector('[data-nav-group="whats-new"]')) {
      var group = makeNavGroup("whats-new", "What's new");
      var menu = group.querySelector(".nav-group-menu");
      WHATS_NEW_LINKS.forEach(function (item) {
        var anchor = document.createElement("a");
        anchor.setAttribute("href", item.href);
        anchor.href = item.href;
        anchor.textContent = item.label;
        if (whatsNewCurrent(item.href)) anchor.classList.add("active");
        menu.appendChild(anchor);
      });
      var roadmap = links.querySelector('[data-nav-group="roadmap"]');
      if (roadmap && roadmap.nextSibling) links.insertBefore(group, roadmap.nextSibling);
      else if (roadmap && roadmap.parentNode) roadmap.parentNode.appendChild(group);
      else links.insertBefore(group, links.firstChild);
    }
    // Song Lab is a top-level menu item on every page, right after Roadmap.
    var lab = links.querySelector('[data-nav-group="song-helper"]');
    if (!lab) {
      lab = document.createElement("div");
      lab.className = "nav-group nav-group-link";
      lab.setAttribute("data-nav-group", "song-helper");
    }
    var labLink = lab.querySelector("a") || document.createElement("a");
    labLink.setAttribute("href", "/song-lab");
    labLink.textContent = "Song Lab";
    labLink.className = "nav-songlab";
    labLink.setAttribute("style", "color:#F3CB47;font-weight:700");
    if (/^\/song-lab(\/|$)/.test(String((window.location && window.location.pathname) || ""))) labLink.setAttribute("aria-current", "page");
    if (!labLink.parentNode) lab.appendChild(labLink);
    var road = links.querySelector('[data-nav-group="roadmap"]');
    if (road && road.parentNode === links) links.insertBefore(lab, road.nextSibling);
    else links.insertBefore(lab, links.firstChild);
  }

  function ensureWhatsNewSide(side) {
    if (!side || !side.querySelector) return;
    var nav = side.querySelector(".side-nav");
    if (!nav) return;
    ensureDashboardMenuLinks(nav);
  }

  function contractAnchor(href, label, currentClass) {
    var link = document.createElement("a");
    link.setAttribute("href", href);
    link.href = href;
    link.textContent = label;
    var on = String(href || "").indexOf("/contracts") === 0 ? contractPathOn(href) : (whatsNewCurrent(href) || contractPathOn(href));
    if (on) link.classList.add(currentClass || "active");
    return link;
  }

  function contractPathOn(href) {
    var path = String((window.location && window.location.pathname) || "");
    var search = String((window.location && window.location.search) || "");
    var target = String(href || "");
    var targetPath = target.split("?")[0];
    var targetQuery = target.indexOf("?") === -1 ? "" : target.slice(target.indexOf("?"));
    if (targetQuery) return (path === targetPath || path === targetPath + "/") && search.indexOf(targetQuery.slice(1)) !== -1;
    if (targetPath === "/contracts") return (path === "/contracts" || path === "/contracts/") && search.indexOf("lane=") === -1;
    return path === targetPath || path === targetPath + "/";
  }

  function fillContractMenu(parent, currentClass) {
    var link = document.createElement("a");
    link.setAttribute("href", "/contracts");
    link.href = "/contracts";
    link.textContent = "Contracts hub";
    if (contractPathOn("/contracts") && String((window.location && window.location.search) || "").indexOf("lane=") === -1) {
      link.classList.add(currentClass || "active");
    }
    parent.appendChild(link);
    CONTRACT_MENU.forEach(function (item) {
      parent.appendChild(contractAnchor(item.href, item.label, currentClass));
    });
  }

  function ensureContractsPublic(links) {
    if (!links || !links.querySelector || links.querySelector('[data-nav-group="contracts"]')) return;
    if (links.getAttribute("data-home-groups") === "1") return;
    var group = makeNavGroup("contracts", "Contracts");
    fillContractMenu(group.querySelector(".nav-group-menu"), "active");
    var whats = links.querySelector('[data-nav-group="whats-new"]');
    var roadmap = links.querySelector('[data-nav-group="roadmap"]');
    if (whats) links.insertBefore(group, whats);
    else if (roadmap && roadmap.nextSibling) links.insertBefore(group, roadmap.nextSibling);
    else if (roadmap && roadmap.parentNode) roadmap.parentNode.appendChild(group);
    else links.insertBefore(group, links.firstChild);
  }

  function ensureContractsSide(side) {
    if (!side || !side.querySelector) return;
    var nav = side.querySelector(".side-nav");
    if (!nav) return;
    var items = [
      { href: "/contracts", label: "Contracts hub" },
      { href: "/contracts/review", label: "Review mine" },
      { href: "/contracts/fix", label: "Fix mine" },
      { href: "/contracts/create", label: "Create mine" },
      { href: "/split-sheets", label: "Split sheets" }
    ];
    items.forEach(function (item) {
      var found = null;
      Array.prototype.forEach.call(nav.querySelectorAll("a"), function (anchor) {
        if (found) return;
        if (hrefMatches(anchor.getAttribute("href") || "", item.href)) found = anchor;
      });
      if (found) {
        found.setAttribute("data-contracts-link", item.href);
        if (item.href === "/contracts") found.textContent = "Contracts hub";
        return;
      }
      var anchor = contractAnchor(item.href, item.label, "on");
      anchor.setAttribute("data-contracts-link", item.href);
      nav.appendChild(anchor);
    });
  }

  // Menu mirrors the homepage: Song Lab, What's new, then Make it / Protect it / Put it out / Grow.
  var HOME_GROUPS = [
    { id: "make", label: "Make it", test: /cover-art|make-human|battle|spark|my-lyrics/ },
    { id: "protect", label: "Protect it", test: /contracts|copyright|qualify|claim|publishing|split|transparency|rights/ },
    { id: "out", label: "Put it out", test: /how-it-works|pricing|signup|upload|(^|\/)ar(\.html)?$|epk|royalties|release-week|already-released|plans|basic|creator|pro\.html/ },
    { id: "grow", label: "Grow", test: /.*/ }
  ];
  var GROUP_EXTRAS = {
    make: [{ href: "/cover-art", label: "Cover Art" }, { href: "/make-human", label: "Make it human" }, { href: "/battle", label: "Battle" }, { href: "/spark", label: "What's hot" }],
    protect: [{ href: "/contracts", label: "Contracts hub" }, { href: "/qualify", label: "Is my song ready?" }, { href: "/copyright", label: "Copyright & publishing" }, { href: "/claim", label: "Claim my human parts" }, { href: "split-sheet.html", label: "Split sheets" }, { href: "publishing.html", label: "Publishing registration" }],
    out: [{ href: "signup.html", label: "Release a song" }, { href: "/research", label: "Research" }],
    grow: [{ href: "/persona.html", label: "Artist Development" }, { href: "/#get-booked-form", label: "Get booked" }, { href: "/destination", label: "Route map" }, { href: "/guide", label: "Guide" }]
  };

  var KEEP_PUBLIC_GROUPS = '[data-nav-group="whats-new"], [data-nav-group="song-helper"], [data-nav-group="style-generator"], [data-nav-group="prompt-generator"]';
  function regroupHomeNav(links) {
    if (!links || !links.querySelectorAll || links.getAttribute("data-home-groups") === "1") return;
    var keep = {};
    Array.prototype.forEach.call(links.querySelectorAll(KEEP_PUBLIC_GROUPS), function (g) { keep[g.getAttribute("data-nav-group")] = g; });
    var seen = {};
    var buckets = { make: [], protect: [], out: [], grow: [] };
    Array.prototype.forEach.call(links.querySelectorAll("a"), function (a) {
      if (a.closest && a.closest(KEEP_PUBLIC_GROUPS)) return;
      var href = String(a.getAttribute("href") || "");
      var label = String(a.textContent || "").replace(/\s+/g, " ").trim();
      if (!href || !label || /song-helper|song-lab|style-generator|prompt-generator/.test(href)) return;
      if (href === "/charts" || /charts\.html$/.test(href)) {
        a = document.createElement("a");
        a.setAttribute("href", "https://www.plainow.com");
        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener");
        a.textContent = "plainow";
        href = "https://www.plainow.com"; label = "plainow";
      }
      var k = href + "|" + label;
      if (seen[k]) return;
      seen[k] = 1;
      for (var i = 0; i < HOME_GROUPS.length; i += 1) {
        if (HOME_GROUPS[i].test.test(href)) { buckets[HOME_GROUPS[i].id].push(a); break; }
      }
    });
    Object.keys(GROUP_EXTRAS).forEach(function (id) {
      GROUP_EXTRAS[id].forEach(function (x) {
        var dup = buckets[id].some(function (a) { return String(a.getAttribute("href") || "").replace(/^\//, "") === x.href.replace(/^\//, ""); });
        if (dup) return;
        var a = document.createElement("a"); a.setAttribute("href", x.href); a.textContent = x.label; buckets[id].push(a);
      });
    });
    function pushUnique(bucket, node) {
      if (!node) return;
      var href = String(node.getAttribute("href") || "");
      var label = String(node.textContent || "").replace(/\s+/g, " ").trim();
      var dup = buckets[bucket].some(function (a) {
        return String(a.getAttribute("href") || "") === href && String(a.textContent || "").replace(/\s+/g, " ").trim() === label;
      });
      if (!dup) buckets[bucket].unshift(node);
    }
    ["song-helper", "style-generator", "prompt-generator"].forEach(function (id) {
      if (keep[id]) pushUnique("make", keep[id].querySelector("a"));
    });
    if (keep["whats-new"]) {
      Array.prototype.forEach.call(keep["whats-new"].querySelectorAll("a"), function (a) { pushUnique("grow", a); });
    }
    var blog = null;
    ["make", "protect", "out", "grow"].forEach(function (id) {
      buckets[id] = buckets[id].filter(function (a) {
        var href = String(a.getAttribute("href") || "");
        var label = String(a.textContent || "").replace(/\s+/g, " ").trim();
        if (label === "Blog" || /(?:^|\/)blog(?:\.html)?$/.test(href)) {
          if (!blog) blog = a;
          return false;
        }
        return true;
      });
    });
    if (!blog) {
      blog = document.createElement("a");
      blog.setAttribute("href", "/blog.html");
      blog.textContent = "Blog";
    }
    while (links.firstChild) links.removeChild(links.firstChild);
    var labels = { make: "Make", protect: "Protect", out: "Release", grow: "More" };
    ["make", "protect", "out"].forEach(function (id) {
      if (!buckets[id].length) return;
      var group = makeNavGroup(id, labels[id]);
      var menu = group.querySelector(".nav-group-menu");
      buckets[id].forEach(function (a) { a.removeAttribute("style"); menu.appendChild(a); });
      links.appendChild(group);
    });
    var blogWrap = document.createElement("div");
    blogWrap.className = "nav-group nav-group-link";
    blogWrap.setAttribute("data-nav-group", "stories");
    blog.removeAttribute("style");
    blogWrap.appendChild(blog);
    links.appendChild(blogWrap);
    var placed = {};
    ["make", "protect", "out"].forEach(function (id) {
      buckets[id].forEach(function (a) { placed[String(a.getAttribute("href") || "")] = 1; });
    });
    buckets.grow = buckets.grow.filter(function (a) { return !placed[String(a.getAttribute("href") || "")]; });
    if (buckets.grow.length) {
      var more = makeNavGroup("grow", labels.grow);
      var moreMenu = more.querySelector(".nav-group-menu");
      buckets.grow.forEach(function (a) { a.removeAttribute("style"); moreMenu.appendChild(a); });
      links.appendChild(more);
    }
    links.setAttribute("data-home-groups", "1");
  }

  var CLEAN_PUBLIC_NAV = [
    { id: "song-lab", href: "/song-lab", label: "Song Lab", songlab: true },
    { id: "cover-art", href: "/cover-art", label: "Cover Art" },
    { id: "battle-bot", href: "/battle-bot", label: "Battle the Bot" },
    { id: "contracts", href: "/contracts", label: "Contracts" },
    { id: "release", label: "Release", links: [
      { href: "/signup", label: "Release a song" },
      { href: "/copyright", label: "Copyright & Publishing" },
      { href: "/boosts", label: "Boosts" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/artist-services.html", label: "Artist services" }
    ] },
    { id: "listen", href: "/featured", label: "Listen" },
    { id: "charts", href: "/charts", label: "SIQA Charts", siqa: true },
    { id: "blog", href: "/blog", label: "Blog" },
    { id: "talk-plai", href: "/plai.html", label: "Talk to Plai" }
  ];

  function publicNavCurrent(href) {
    var path = String((window.location && window.location.pathname) || "");
    var file = hrefFile(path);
    var target = String(href || "").split("?")[0].split("#")[0];
    if (target === "/blog" || target === "/blog.html") return isBlogPage();
    if (target === "/featured") return file === "featured" || file === "featured.html" || /(^|\/)featured(\/|$)/.test(path);
    if (target === "/charts") return file === "charts" || file.indexOf("charts") === 0;
    if (target === "/song-lab") return file === "song-lab" || file === "song-lab.html";
    if (target === "/cover-art" || target === "/album-cover-maker") return file === "cover-art" || file === "cover-art.html" || file === "album-cover-maker";
    if (target === "/battle-bot") return file === "battle-bot" || file === "battle" || file === "battle.html";
    if (target === "/contracts") return /(^|\/)contracts(\/|$|\.html)/.test(path) || file.indexOf("contracts") === 0;
    if (target === "/signup") return file === "signup" || file === "signup.html";
    if (target === "/copyright") return file === "copyright" || file === "copyright.html" || file === "publishing" || file === "publishing.html" || file === "ipi-guide" || file === "claim" || file === "qualify";
    if (target === "/boosts") return file === "boosts" || file === "boosts.html" || file === "billboards" || file === "billboards.html";
    if (target === "/how-it-works") return file === "how-it-works" || file === "how-it-works.html" || file === "royalties" || file === "royalties.html" || file === "transparency" || file === "transparency.html" || file === "faq" || file === "faq.html" || file === "destination" || file === "destination.html";
    if (target.indexOf("artist-services") !== -1) return file.indexOf("artist-services") === 0 || file === "ar" || file === "ar.html" || file === "epk" || file === "epk.html" || file === "persona" || file === "persona.html" || file === "release-week" || file === "release-week.html" || file === "research" || file === "research.html";
    if (target === "/plai.html" || target === "/plai" || target === "/talk.html") return file === "plai" || file === "plai.html" || file === "talk" || file === "talk.html";
    return false;
  }

  function makeCleanNavAnchor(item) {
    var anchor = document.createElement("a");
    anchor.setAttribute("href", item.href);
    anchor.href = item.href;
    anchor.textContent = item.label;
    if (item.siqa) {
      anchor.className = "nav-siqa";
      anchor.setAttribute("style", "color:#F3CB47");
    }
    if (item.songlab) {
      anchor.className = "nav-songlab";
      anchor.setAttribute("style", "color:#F3CB47;font-weight:700");
    }
    if (publicNavCurrent(item.href)) {
      anchor.classList.add("active");
      anchor.setAttribute("aria-current", "page");
    }
    return anchor;
  }

  function buildCleanPublicNav(links) {
    if (!links) return;
    while (links.firstChild) links.removeChild(links.firstChild);
    CLEAN_PUBLIC_NAV.forEach(function (item) {
      if (item.links) {
        var group = makeNavGroup(item.id, item.label);
        var menu = group.querySelector(".nav-group-menu");
        item.links.forEach(function (sub) {
          menu.appendChild(makeCleanNavAnchor(sub));
        });
        links.appendChild(group);
        return;
      }
      var wrap = document.createElement("div");
      wrap.className = "nav-group nav-group-link";
      wrap.setAttribute("data-nav-group", item.id);
      wrap.appendChild(makeCleanNavAnchor(item));
      links.appendChild(wrap);
    });
    links.setAttribute("data-nav-sections", "1");
    links.setAttribute("data-home-groups", "1");
    links.setAttribute("data-clean-nav", "1");
    wirePublicNavGroups(links);
  }

  function setupPublicNavSections(links) {
    if (!links) return;
    if (document.body && document.body.classList.contains("home-v4")) return;
    foldPublicPlanHeroes(links);
    buildCleanPublicNav(links);
    return;
    if (links.querySelector("[data-nav-group]")) {
      ensurePublicRoadmap(links);
      ensureWhatsNewPublic(links);
      ensureContractsPublic(links);
      regroupHomeNav(links);
      ensureCreateToolsPublic(links);
      wirePublicNavGroups(links);
      return;
    }

    var found = {};
    Array.prototype.forEach.call(links.querySelectorAll("a"), function (anchor) {
      var key = publicNavKey(anchor);
      if (!key || found[key]) {
        if (anchor.parentNode) anchor.parentNode.removeChild(anchor);
        return;
      }
      found[key] = anchor;
      if (anchor.parentNode) anchor.parentNode.removeChild(anchor);
    });
    var leftovers = [];
    Array.prototype.forEach.call(links.children, function (child) { leftovers.push(child); });
    leftovers.forEach(function (child) {
      if (child.parentNode === links) links.removeChild(child);
    });

    var prefix = needsRootPublicHref() ? "/" : "";
    var how = takeAnchor(found, "how", prefix + "how-it-works.html", "How it works");
    var plans = takeAnchor(found, "plans", prefix + "index.html#pricing", "All free");
    var basic = takeAnchor(found, "basic", prefix + "basic.html", "Learn more: Basic");
    var creator = takeAnchor(found, "creator", prefix + "creator.html", "Learn more: Creator");
    var pro = takeAnchor(found, "pro", prefix + "pro.html", "Learn more: Pro");
    var ar = takeAnchor(found, "ar", prefix + "ar.html", "A&R");
    var epk = takeAnchor(found, "epk", prefix + "epk.html", "EPK");
    var paid = takeAnchor(found, "paid", prefix + "royalties.html", "How you get paid", "nav-paid");
    var transparency = takeAnchor(found, "transparency", prefix + "transparency.html", "Transparency");
    var faq = takeAnchor(found, "faq", prefix + "faq.html", "FAQ");
    var charts = takeAnchor(found, "charts", "/charts", "SIQA Charts", "nav-siqa");
    var blog = takeAnchor(found, "blog", prefix + "blog.html", "Blog");
    var roadmap = takeAnchor(found, "roadmap", "/destination", "Roadmap");
    if (charts && !charts.getAttribute("style")) charts.setAttribute("style", "color:#F3CB47");

    ["how", "plans", "basic", "creator", "pro", "ar", "epk", "paid", "transparency", "faq", "charts", "blog", "roadmap"].forEach(function (key) {
      markPublicCurrent(found[key], key);
    });

    var product = makeNavGroup("product", "Product");
    var productMenu = product.querySelector(".nav-group-menu");
    productMenu.appendChild(how);
    productMenu.appendChild(plans);
    foldPublicPlanHeroes(productMenu);

    var after = makeNavGroup("after", "After upload");
    var afterMenu = after.querySelector(".nav-group-menu");
    afterMenu.appendChild(ar);
    afterMenu.appendChild(epk);
    afterMenu.appendChild(paid);

    var trust = makeNavGroup("trust", "Trust");
    var trustMenu = trust.querySelector(".nav-group-menu");
    trustMenu.appendChild(transparency);
    trustMenu.appendChild(faq);

    links.appendChild(makeRoadmapGroup(roadmap));
    ensureWhatsNewPublic(links);
    ensureContractsPublic(links);
    links.appendChild(product);
    links.appendChild(after);
    links.appendChild(trust);
    links.appendChild(makeNavLinkGroup("listen", "Listen", charts));
    links.appendChild(makeNavLinkGroup("stories", "Stories", blog));
    links.setAttribute("data-nav-sections", "1");
    regroupHomeNav(links);
    ensureCreateToolsPublic(links);
    wirePublicNavGroups(links);
  }

  function ensureCreateToolsPublic(links) {
    if (!links || !links.querySelector) return;
    var menu = links.querySelector('[data-nav-group="make"] .nav-group-menu') || links;
    CREATE_TOOL_LINKS.forEach(function (item) {
      var found = null;
      Array.prototype.forEach.call(links.querySelectorAll("a"), function (anchor) {
        if (found) return;
        var href = anchor.getAttribute("href") || "";
        if (href === item.href || href === item.href + ".html") found = anchor;
      });
      if (found) {
        found.textContent = item.label;
        return;
      }
      var anchor = document.createElement("a");
      anchor.setAttribute("href", item.href);
      anchor.href = item.href;
      anchor.textContent = item.label;
      if (whatsNewCurrent(item.href)) anchor.setAttribute("aria-current", "page");
      menu.appendChild(anchor);
    });
  }

  function setupPublicBlogLink(links) {
    if (!links) return;
    setupPublicNavSections(links);
    var blog = findNavBlog(links);
    if (blog && isBlogPage()) blog.classList.add("active");
  }

  var FOOTER_JOURNEY = [
    {
      key: "create",
      title: "Create",
      links: [
        { href: "/song-lab", label: "Song Lab" },
        { href: "/cover-art", label: "Cover Art" },
        { href: "/battle-bot", label: "Battle the Bot" },
        { href: "/spark", label: "What's hot" }
      ]
    },
    {
      key: "release",
      title: "Release",
      links: [
        { href: "/signup", label: "Release a song" },
        { href: "/copyright", label: "Copyright & Publishing" },
        { href: "/boosts", label: "Boosts" },
        { href: "/how-it-works", label: "How it works" }
      ]
    },
    {
      key: "contracts",
      title: "Contracts",
      links: [
        { href: "/contracts", label: "Contracts" }
      ]
    },
    {
      key: "artist",
      title: "Artist services",
      links: [
        { href: "/ar", label: "A&R" },
        { href: "/epk-maker", label: "EPK" },
        { href: "/persona", label: "Artist Development" },
        { href: "/#get-booked-form", label: "Get booked" },
        { href: "/release-week", label: "Release week" },
        { href: "/research", label: "Research" }
      ]
    },
    {
      key: "learn",
      title: "Learn",
      links: [
        { href: "/royalties", label: "How you get paid" },
        { href: "/transparency", label: "Transparency" },
        { href: "/destination", label: "Roadmap" },
        { href: "/faq", label: "FAQ" },
        { href: "/free", label: "How is PLAIGROUND free?" },
        { href: "/charts", label: "SIQA Charts" }
      ]
    }
  ];

  function footerPageHref(href, root) {
    var value = String(href || "");
    if (!value || value.charAt(0) === "/" || value.charAt(0) === "#" || value.indexOf("://") !== -1) return value;
    return root ? "/" + value : value;
  }

  function footerUsesRoot(footer) {
    var rooted = 0;
    var relative = 0;
    Array.prototype.forEach.call(footer.querySelectorAll("a"), function (anchor) {
      var href = anchor.getAttribute("href") || "";
      if (/^\/(?:how-it-works|ar|about|index)\.html/.test(href)) rooted += 1;
      else if (/^(?:how-it-works|ar|about|index)\.html/.test(href)) relative += 1;
    });
    return rooted > relative;
  }

  function footerLinkColumn(title, links, root, key) {
    var node = document.createElement("div");
    node.className = "footer-col";
    if (key) node.setAttribute("data-footer-journey", key);
    var heading = document.createElement("h4");
    heading.textContent = title;
    node.appendChild(heading);
    links.forEach(function (item) {
      var anchor = document.createElement("a");
      var href = footerPageHref(item.href, root);
      anchor.setAttribute("href", href);
      anchor.href = href;
      if (item.target) anchor.setAttribute("target", item.target);
      if (item.rel) anchor.setAttribute("rel", item.rel);
      anchor.textContent = item.label;
      node.appendChild(anchor);
    });
    return node;
  }

  function footerKeptColumn(grid, title) {
    var cols = grid.querySelectorAll(".footer-col");
    var i;
    for (i = 0; i < cols.length; i += 1) {
      var heading = cols[i].querySelector("h4");
      var label = heading ? String(heading.textContent || "").replace(/\s+/g, " ").trim() : "";
      if (label.toLowerCase() === title.toLowerCase()) return cols[i];
    }
    return null;
  }

  function ensureReleaseWeekLink(footer) {
    if (!footer || !footer.querySelectorAll) return;
    var cols = footer.querySelectorAll(".footer-col");
    var i;
    for (i = 0; i < cols.length; i += 1) {
      var heading = cols[i].querySelector("h4");
      var label = heading ? String(heading.textContent || "").replace(/\s+/g, " ").trim() : "";
      if (label !== "Grow") continue;
      var found = cols[i].querySelector('a[href="/release-week"], a[href="release-week.html"]');
      if (found) return;
      var charts = null;
      Array.prototype.forEach.call(cols[i].querySelectorAll("a"), function (anchor) {
        var href = anchor.getAttribute("href") || "";
        if (!charts && (href === "/charts" || href === "charts.html" || String(anchor.textContent || "").replace(/\s+/g, " ").trim() === "SIQA Charts")) charts = anchor;
      });
      var link = document.createElement("a");
      link.setAttribute("href", "/release-week");
      link.href = "/release-week";
      link.textContent = "Release week";
      if (charts) cols[i].insertBefore(link, charts);
      else cols[i].appendChild(link);
      return;
    }
  }

  var TRUST_CLEAN = {
    "royalties.html": "/royalties",
    "transparency.html": "/transparency",
    "about.html": "/about",
    "contact.html": "/contact",
    "rights.html": "/rights",
    "publishing.html": "/publishing",
    "persona.html": "/persona",
    "terms.html": "/terms",
    "privacy.html": "/privacy"
  };

  function isMarketingHome() {
    var path = "/";
    try { path = String(window.location.pathname || "/"); } catch (err) {}
    if (path.length > 1 && path.charAt(path.length - 1) === "/") path = path.slice(0, -1);
    return path === "" || path === "/" || path === "/index.html" || path === "/index" || path === "/es" || path === "/pt" || path === "/fr";
  }

  function ensureSiteIcons() {
    if (!document.head || !document.querySelector) return;
    if (!document.querySelector('link[rel="icon"], link[rel="shortcut icon"]')) {
      var icon = document.createElement("link");
      icon.rel = "icon";
      icon.href = "/favicon.ico";
      icon.sizes = "any";
      document.head.appendChild(icon);
    }
    if (!document.querySelector('link[rel="apple-touch-icon"]')) {
      var apple = document.createElement("link");
      apple.rel = "apple-touch-icon";
      apple.href = "/apple-touch-icon.png";
      document.head.appendChild(apple);
    }
  }

  function footerColumn(footer, title) {
    var found = null;
    Array.prototype.forEach.call(footer.querySelectorAll(".footer-col"), function (node) {
      var heading = node.querySelector("h4");
      var label = heading ? String(heading.textContent || "").replace(/\s+/g, " ").trim() : "";
      if (label.toLowerCase() === String(title || "").toLowerCase()) found = node;
    });
    return found;
  }

  function ensureFooterLink(footer, title, href, label) {
    var col = footerColumn(footer, title);
    if (!col) return;
    var links = col.querySelectorAll("a");
    var i;
    for (i = 0; i < links.length; i += 1) {
      if ((links[i].getAttribute("href") || "") === href) return;
    }
    var link = document.createElement("a");
    link.setAttribute("href", href);
    link.textContent = label;
    col.appendChild(link);
  }

  var PLAINOW_HREF = "https://www.plainow.com";

  function ensurePlainowFooter(footer) {
    var col = footerColumn(footer, "Company");
    if (!col) return;
    var links = col.querySelectorAll("a");
    var i;
    for (i = 0; i < links.length; i += 1) {
      var href = links[i].getAttribute("href") || "";
      if (href === PLAINOW_HREF || href === PLAINOW_HREF + "/") {
        if (!links[i].getAttribute("target")) links[i].setAttribute("target", "_blank");
        if (!links[i].getAttribute("rel")) links[i].setAttribute("rel", "noopener");
        return;
      }
    }
    var link = document.createElement("a");
    link.setAttribute("href", PLAINOW_HREF);
    link.href = PLAINOW_HREF;
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener");
    link.textContent = "PLAINOW";
    col.appendChild(link);
  }

  function pointTrustHrefs() {
    ensureSiteIcons();
    if (isMarketingHome() || !document.querySelectorAll) return;
    Array.prototype.forEach.call(document.querySelectorAll("a[href]"), function (anchor) {
      var href = anchor.getAttribute("href") || "";
      var hash = "";
      var query = "";
      var cut = href;
      var hashAt = cut.indexOf("#");
      if (hashAt !== -1) { hash = cut.slice(hashAt); cut = cut.slice(0, hashAt); }
      var queryAt = cut.indexOf("?");
      if (queryAt !== -1) { query = cut.slice(queryAt); cut = cut.slice(0, queryAt); }
      var key = cut.replace(/^\//, "");
      if (!TRUST_CLEAN[key]) return;
      anchor.setAttribute("href", TRUST_CLEAN[key] + query + hash);
    });
    var footer = document.querySelector("footer");
    if (!footer) return;
    ensureFooterLink(footer, "After upload", "/royalties", "How you get paid");
    ensureFooterLink(footer, "Learn", "/free", "How is PLAIGROUND free?");
    ensureFooterLink(footer, "Trust", "/transparency", "Transparency");
    ensureFooterLink(footer, "Trust", "/publishing", "Publishing");
    ensureFooterLink(footer, "Trust", "/persona", "Artist development");
    ensureFooterLink(footer, "Company", "/about", "About us");
    ensureFooterLink(footer, "Company", "/plaiground-media", "PLAIGROUND Media");
    ensureFooterLink(footer, "Company", "/contact", "Contact us");
    ensurePlainowFooter(footer);
    ensureFooterLink(footer, "Legal", "/rights", "Rights Attestation");
    ensureFooterLink(footer, "Legal", "/terms", "Terms of Service");
    ensureFooterLink(footer, "Legal", "/privacy", "Privacy");
  }

  function setupPublicFooter() {
    var footer = document.querySelector("footer");
    if (!footer || !footer.querySelector) return;
    if (document.body && document.body.classList.contains("home-v4")) return;
    var grid = footer.querySelector(".footer-grid");
    if (!grid) {
      ensurePlainowFooter(footer);
      return;
    }
    var path = String((window.location && window.location.pathname) || "");
    if (/(^|\/)terms\.html$/.test(path)) {
      ensurePlainowFooter(footer);
      return;
    }
    var root = footerUsesRoot(footer);
    var trust = footerKeptColumn(grid, "Trust") || footerLinkColumn("Trust", [
      { href: "transparency.html", label: "Transparency" },
      { href: "faq.html", label: "FAQ" }
    ], root);
    var company = footerKeptColumn(grid, "Company") || footerLinkColumn("Company", [
      { href: "about.html", label: "About us" },
      { href: "blog.html", label: "Blog" },
      { href: "contact.html", label: "Contact us" },
      { href: "https://www.plainow.com", label: "PLAINOW", target: "_blank", rel: "noopener" }
    ], root);
    var legal = footerKeptColumn(grid, "Legal") || footerLinkColumn("Legal", [
      { href: "terms.html", label: "Terms of Service" },
      { href: "rights.html", label: "Rights Attestation" },
      { href: "privacy.html", label: "Privacy" }
    ], root);
    var account = footerKeptColumn(grid, "Account") || footerLinkColumn("Account", [
      { href: "login.html", label: "Sign in" },
      { href: "signup.html", label: "Create account" }
    ], root);
    var oldCols = [];
    Array.prototype.forEach.call(grid.querySelectorAll(".footer-col"), function (node) { oldCols.push(node); });
    oldCols.forEach(function (node) {
      if (node.parentNode) node.parentNode.removeChild(node);
    });
    FOOTER_JOURNEY.forEach(function (spec) {
      grid.appendChild(footerLinkColumn(spec.title, spec.links, root, spec.key));
    });
    grid.appendChild(trust);
    grid.appendChild(company);
    grid.appendChild(legal);
    grid.appendChild(account);
    grid.setAttribute("data-footer-journey", "1");
    ensureFooterLink(footer, "Company", "/plaiground-media", "PLAIGROUND Media");
    ensurePlainowFooter(footer);
  }

  function ensureBlogMediaLink() {
    var path = "/";
    try { path = String(window.location.pathname || "/"); } catch (err) {}
    if (path.length > 1 && path.charAt(path.length - 1) === "/") path = path.slice(0, -1);
    if (path !== "/blog" && path !== "/blog.html") return;
    if (!document.querySelector || document.querySelector("[data-plaiground-media-link]")) return;
    var hero = document.querySelector(".page-hero .wrap") || document.querySelector(".page-hero");
    if (!hero) return;
    var line = document.createElement("p");
    line.className = "sub";
    line.setAttribute("data-plaiground-media-link", "1");
    line.appendChild(document.createTextNode("PLAIGROUND Media coverage is listed on "));
    var link = document.createElement("a");
    link.href = "/plaiground-media";
    link.textContent = "the PLAIGROUND Media page";
    line.appendChild(link);
    line.appendChild(document.createTextNode("."));
    hero.appendChild(line);
  }

  function ensureCreateToolFooter(footer) {
    if (!footer || !footer.querySelector) return;
    var col = footerColumn(footer, "Create");
    if (!col) return;
    Array.prototype.forEach.call(col.querySelectorAll("a"), function (anchor) {
      var label = String(anchor.textContent || "").replace(/\s+/g, " ").trim();
      if (label === "Song Helper") {
        anchor.textContent = "Song Lab";
        anchor.setAttribute("href", "/song-lab");
      }
      if (label === "New music") anchor.textContent = "What's hot";
    });
  }

  function markRoadmapLink(nav) {
    if (!nav || !nav.querySelectorAll) return;
    Array.prototype.forEach.call(nav.querySelectorAll("a"), function (anchor) {
      var href = anchor.getAttribute("href") || "";
      if (isRoadmapHref(href) || linkText(anchor) === "Roadmap") anchor.classList.add("side-roadmap");
    });
  }

  function ensureSignedInRoadmap(side) {
    if (!side || !side.querySelector) return;
    var nav = side.querySelector(".side-nav");
    if (!nav) return;
    var labels = nav.querySelectorAll(".side-label");
    var shared = false;
    var i;
    for (i = 0; i < labels.length; i += 1) {
      if (String(labels[i].textContent || "").replace(/\s+/g, " ").trim() === "Create") shared = true;
    }
    if (!shared) return;
    var existing = null;
    Array.prototype.forEach.call(nav.querySelectorAll("a"), function (anchor) {
      if (existing) return;
      if (isRoadmapHref(anchor.getAttribute("href") || "") || linkText(anchor) === "Roadmap") existing = anchor;
    });
    if (!existing) {
      existing = document.createElement("a");
      existing.setAttribute("href", "/destination");
      existing.href = "/destination";
      existing.textContent = "Roadmap";
    }
    if (nav.firstElementChild !== existing) nav.insertBefore(existing, nav.firstElementChild);
    var mine = null;
    Array.prototype.forEach.call(nav.querySelectorAll("a"), function (anchor) {
      if (mine) return;
      var href = anchor.getAttribute("href") || "";
      if (href === "/my-roadmap" || href === "/my-roadmap/" || href === "my-roadmap.html" || linkText(anchor) === "My roadmap") mine = anchor;
    });
    if (!mine) {
      mine = document.createElement("a");
      mine.setAttribute("href", "/my-roadmap");
      mine.textContent = "My roadmap";
    }
    if (existing.nextSibling !== mine) {
      if (mine.parentNode) mine.parentNode.removeChild(mine);
      if (existing.nextSibling) nav.insertBefore(mine, existing.nextSibling);
      else nav.appendChild(mine);
    }
    var file = hrefFile((window.location && window.location.pathname) || "");
    if (file === "destination" || file === "destination.html") existing.classList.add("on");
    if (file === "my-roadmap" || file === "my-roadmap.html") mine.classList.add("on");
  }

  function placeSidePriceUnderPricing(nav) {
    if (!nav || !nav.querySelector) return;
    Array.prototype.forEach.call(nav.querySelectorAll("a"), function (anchor) {
      var href = anchor.getAttribute("href") || "";
      var label = String(anchor.textContent || "").replace(/\s+/g, " ").trim();
      if (label === "Pricing" || /#pricing$/.test(href)) {
        if (anchor.parentNode) anchor.parentNode.removeChild(anchor);
      }
    });
  }

  function setupResearchLink(side) {
    if (!side || !side.querySelector) return;
    var nav = side.querySelector(".side-nav");
    if (!nav || nav.querySelector('a[href="/research"], a[href="research.html"]')) return;
    var link = document.createElement("a");
    link.setAttribute("href", "/research");
    link.textContent = "Research";
    var file = "";
    try {
      file = String((window.location && window.location.pathname) || "").split("/").pop();
    } catch (err) {}
    if (file === "research" || file === "research.html") link.classList.add("on");
    nav.appendChild(link);
  }

  function setupAppBlogLink(side) {
    if (!side || !side.querySelector) return;
    var nav = side.querySelector(".side-nav");
    if (!nav) return;
    var blog = findNavBlog(nav);
    if (!blog) {
      blog = document.createElement("a");
      blog.href = "blog.html";
      blog.textContent = "Blog";
    }
    if (isBlogPage()) blog.classList.add("on");
    if (blog.parentNode) blog.parentNode.removeChild(blog);
    var siqa = findNavSiqa(nav);
    if (siqa && siqa.parentNode === nav) nav.insertBefore(blog, siqa);
    else nav.appendChild(blog);
    if (siqa && nav.lastElementChild !== siqa) nav.appendChild(siqa);
    placeSidePriceUnderPricing(nav);
  }

  function setupPublicPlansMenu(links) {
    foldPublicPlanHeroes(links);
  }

  var PUBLIC_SOCIALS_HTML =
    '<a href="https://www.facebook.com/profile.php?id=61593116849937" target="_blank" rel="noopener" aria-label="Facebook" title="Facebook">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"/></svg>' +
    '</a>' +
    '<a href="https://www.instagram.com/plaigroundmusic" target="_blank" rel="noopener" aria-label="Instagram" title="Instagram">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm10 2H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm-5 3.2A3.8 3.8 0 1 1 8.2 12 3.8 3.8 0 0 1 12 8.2zm0 2A1.8 1.8 0 1 0 13.8 12 1.8 1.8 0 0 0 12 10.2zM17.2 6.6a.9.9 0 1 1-.9.9.9.9 0 0 1 .9-.9z"/></svg>' +
    '</a>';

  function setupPublicSocials() {
    document.querySelectorAll(".socials").forEach(function (el) {
      el.innerHTML = PUBLIC_SOCIALS_HTML;
    });
  }

  function setupSignedInPublicAppChrome() {
    var header = document.querySelector("header.nav");
    var side = document.querySelector(".side");
    var topbar = document.querySelector(".topbar");
    if (!header || !side || !topbar) return;

    function apply(signedIn) {
      document.body.classList.toggle("app", signedIn);
      side.hidden = !signedIn;
      topbar.hidden = !signedIn;
      header.hidden = !!signedIn;
      var footer = document.querySelector("footer");
      if (footer) footer.hidden = !!signedIn;
      if (signedIn) setupAppMenu();
    }

    apply(isSignedInPublic());
    var api = window.PlaigroundMembership;
    if (api && typeof api.whenReady === "function") {
      api.whenReady(function () { apply(isSignedInPublic()); });
    }
  }

  function loadProblemChrome() {
    var doc = document;
    if (!doc) return;
    if (doc.body && doc.body.classList && doc.body.classList.contains("app") === false) {
      if (!doc.querySelector || !doc.querySelector(".side-nav, .flow-top, [data-problem-form]")) return;
    }
    function start() {
      if (window.PlaigroundProblem && typeof window.PlaigroundProblem.mount === "function") {
        window.PlaigroundProblem.mount();
      }
    }
    if (window.PlaigroundProblem) {
      start();
      return;
    }
    var existing = doc.querySelector && doc.querySelector('script[src="problem.js"]');
    if (existing) {
      if (existing.addEventListener) existing.addEventListener("load", start);
      return;
    }
    if (!doc.createElement) return;
    var script = doc.createElement("script");
    script.src = "problem.js";
    script.onload = start;
    var parent = doc.body || doc.documentElement;
    if (parent && parent.appendChild) parent.appendChild(script);
  }

  if (window.PLAI_FLOW_MENU_ONLY) {
    setupFlowMenu();
    return;
  }
  setupSignedInPublicAppChrome();
  setupAppMenu();
  setupPublicMenu();
  pointSongLabEntries();
  if (window.PlaigroundMembership && typeof window.PlaigroundMembership.whenReady === "function") {
    window.PlaigroundMembership.whenReady(pointSongLabEntries);
  }
  pointTrustHrefs();
  ensureBlogMediaLink();
  setupPublicSocials();
  setupBrandLogos();
  loadProblemChrome();

  var PUBLIC_PIXEL_PAGES = {
    "": true,
    "index.html": true,
    "about.html": true,
    "how.html": true,
    "how-it-works.html": true,
    "faq.html": true,
    "contact.html": true,
    "basic.html": true,
    "creator.html": true,
    "pro.html": true,
    "signup.html": true,
    "login.html": true,
    "forgot.html": true,
    "magic.html": true,
    "confirm.html": true,
    "confirmed.html": true,
    "terms.html": true,
    "privacy.html": true,
    "rights.html": true,
    "cowriter.html": true,
    "publishing.html": true,
    "publishing-confirm.html": true,
    "blog.html": true,
    "blog": true,
    "blog-welcome.html": true,
    "welcome": true,
    "blog-first-release.html": true,
    "first-release": true,
    "blog-meet-plai.html": true,
    "meet-plai": true,
    "blog-meet-siva.html": true,
    "meet-siva": true,
    "blog-what-a-human-did.html": true,
    "what-a-human-did": true,
    "song-helper.html": true,
    "song-helper": true,
    "cover-art.html": true,
    "cover-art": true
  };

  function pixelPageFile() {
    var file = String((window.location && window.location.pathname) || "").split("/").pop() || "index.html";
    if (!file || file === "/") file = "index.html";
    return file.toLowerCase();
  }

  function isPublicPixelPage() {
    return !!PUBLIC_PIXEL_PAGES[pixelPageFile()];
  }

  function pixelIdOk(value) {
    return /^\d{5,20}$/.test(String(value || "").trim());
  }

  function tiktokIdOk(value) {
    return /^[A-Za-z0-9]{10,32}$/.test(String(value || "").trim());
  }

  function ga4IdOk(value) {
    return /^G-[A-Z0-9]{4,20}$/i.test(String(value || "").trim());
  }

  /* launch-pixels: standard events only. No email, name, or account id.
     Public ids are fallbacks. A real id from /api/auth/pixel still wins.
     TikTok has no fallback. */
  var GA4_FALLBACK = "G-3033FJLNC7";
  var META_FALLBACK = "1646654180170753";
  var PIXEL_NAMES = {
    PageView: true,
    CompleteRegistration: true,
    SubmitApplication: true,
    Lead: true,
    InitiateCheckout: true,
    Purchase: true
  };
  var TIKTOK_NAMES = {
    PageView: "Pageview",
    CompleteRegistration: "CompleteRegistration",
    SubmitApplication: "SubmitForm",
    Lead: "SubmitForm",
    InitiateCheckout: "InitiateCheckout",
    Purchase: "CompletePayment"
  };
  var GA4_NAMES = {
    CompleteRegistration: "sign_up",
    SubmitApplication: "submit_application",
    Lead: "generate_lead",
    InitiateCheckout: "begin_checkout",
    Purchase: "purchase"
  };

  function consentChoice() {
    var raw = "";
    try {
      var parts = String(document.cookie || "").split(";");
      for (var i = 0; i < parts.length; i += 1) {
        var bit = parts[i].replace(/^\s+/, "");
        if (bit.indexOf("plaiground_consent=") === 0) raw = decodeURIComponent(bit.slice(19));
      }
    } catch (err) {}
    if (!raw) {
      try { raw = window.localStorage ? String(window.localStorage.getItem("plaiground.consent") || "") : ""; } catch (err2) {}
    }
    var value = String(raw || "").trim().toLowerCase();
    if (value === "denied" || value === "0" || value === "no") return "denied";
    if (value === "granted" || value === "1" || value === "yes" || value === "all") return "granted";
    return "";
  }

  function adsAllowed() {
    return consentChoice() !== "denied";
  }

  function firePixel(name) {
    var eventName = String(name || "").trim();
    if (!PIXEL_NAMES[eventName] || !adsAllowed()) return;
    if (window.PlaigroundMetaPixel && window.PlaigroundMetaPixel.track) {
      if (eventName !== "PageView") window.PlaigroundMetaPixel.track(eventName);
    } else if (window.fbq && window.PlaigroundPixel.meta) window.fbq("track", eventName);
    if (window.ttq && window.ttq.track && window.PlaigroundPixel.tiktok) {
      if (eventName === "PageView") window.ttq.page();
      else window.ttq.track(TIKTOK_NAMES[eventName]);
    }
    if (window.gtag && window.PlaigroundPixel.ga4 && GA4_NAMES[eventName]) {
      window.gtag("event", GA4_NAMES[eventName]);
    }
  }

  var lastPixelRoute = "";

  function pixelRouteKey() {
    var path = "/";
    var hash = "";
    try {
      path = String(window.location.pathname || "/");
      hash = String(window.location.hash || "");
    } catch (err) {}
    return path + hash;
  }

  function trackPageView() {
    if (!adsAllowed() || !window.PlaigroundPixel) return;
    if (!window.PlaigroundPixel.meta && !window.PlaigroundPixel.ga4 && !window.PlaigroundPixel.tiktok) return;
    var route = pixelRouteKey();
    if (!route || route === lastPixelRoute) return;
    lastPixelRoute = route;
    if (!(window.PlaigroundMetaPixel && window.PlaigroundMetaPixel.track) && window.fbq && window.PlaigroundPixel.meta) window.fbq("track", "PageView");
    if (window.ttq && window.ttq.page && window.PlaigroundPixel.tiktok) window.ttq.page();
    if (window.gtag && window.PlaigroundPixel.ga4) {
      var pagePath = route;
      var pageLocation = "";
      try {
        pagePath = String(window.location.pathname || "/") + String(window.location.search || "") + String(window.location.hash || "");
        pageLocation = String(window.location.href || "");
      } catch (err2) {}
      window.gtag("event", "page_view", {
        page_path: pagePath,
        page_location: pageLocation,
        page_title: (document && document.title) || ""
      });
    }
  }

  function watchPixelRoutes() {
    if (window.PlaigroundPixelRoutes) return;
    window.PlaigroundPixelRoutes = true;
    if (window.history) {
      ["pushState", "replaceState"].forEach(function (name) {
        var original = window.history[name];
        if (typeof original !== "function") return;
        window.history[name] = function () {
          var result = original.apply(window.history, arguments);
          trackPageView();
          return result;
        };
      });
    }
    window.addEventListener("popstate", trackPageView);
    window.addEventListener("hashchange", trackPageView);
  }

  window.PlaigroundPixel = {
    id: "",
    meta: "",
    tiktok: "",
    ga4: "",
    ready: false,
    q: [],
    track: function (name) {
      var eventName = String(name || "").trim();
      if (!PIXEL_NAMES[eventName]) return;
      if (!adsAllowed()) return;
      if (!this.meta && !this.tiktok && !this.ga4) {
        this.q.push(eventName);
        return;
      }
      firePixel(eventName);
    }
  };

  function drainPixelQueue() {
    var queued = window.PlaigroundPixel.q.slice();
    window.PlaigroundPixel.q = [];
    var prior = window.PlaigroundPixelQueue;
    if (Array.isArray(prior)) {
      prior.forEach(function (name) { queued.push(name); });
      window.PlaigroundPixelQueue = [];
    }
    queued.forEach(function (name) { firePixel(name); });
  }

  function consumeSignupPixel() {
    try {
      if (window.sessionStorage && window.sessionStorage.getItem("plaigroundCompleteRegistration") === "1") {
        window.PlaigroundPixel.track("CompleteRegistration");
        window.sessionStorage.removeItem("plaigroundCompleteRegistration");
      }
    } catch (err) {}
  }

  function injectMetaPixel(id) {
    if (!pixelIdOk(id) || !adsAllowed()) return;
    if (window.fbq && window.PlaigroundPixel.meta) return;
    window.PlaigroundPixel.id = id;
    window.PlaigroundPixel.meta = id;
    if (!window.fbq) {
      (function (f, b, e, v, n, t, s) {
        if (f.fbq) return;
        n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n;
        n.loaded = !0;
        n.version = "2.0";
        n.queue = [];
        t = b.createElement(e);
        t.async = !0;
        t.src = v;
        s = b.getElementsByTagName(e)[0];
        if (s && s.parentNode) s.parentNode.insertBefore(t, s);
      })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    }
    window.fbq("init", id);
    window.PlaigroundPixel.ready = true;
  }

  function injectTikTokPixel(id) {
    if (!tiktokIdOk(id) || !adsAllowed()) return;
    if (window.PlaigroundPixel.tiktok) return;
    (function (w, d, t) {
      w.TiktokAnalyticsObject = t;
      var ttq = w[t] = w[t] || [];
      ttq.methods = ["page", "track", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"];
      ttq.setAndDefer = function (obj, method) {
        obj[method] = function () {
          obj.push([method].concat(Array.prototype.slice.call(arguments, 0)));
        };
      };
      for (var i = 0; i < ttq.methods.length; i += 1) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.load = function (pixelId) {
        var src = "https://analytics.tiktok.com/i18n/pixel/events.js";
        ttq._i = ttq._i || {};
        ttq._i[pixelId] = [];
        ttq._t = ttq._t || {};
        ttq._t[pixelId] = +new Date();
        ttq._o = ttq._o || {};
        ttq._o[pixelId] = {};
        var script = d.createElement("script");
        script.type = "text/javascript";
        script.async = true;
        script.src = src + "?sdkid=" + pixelId + "&lib=" + t;
        var first = d.getElementsByTagName("script")[0];
        if (first && first.parentNode) first.parentNode.insertBefore(script, first);
      };
      ttq.load(id);
    })(window, document, "ttq");
    window.PlaigroundPixel.tiktok = id;
  }

  function injectGa4(id) {
    if (!ga4IdOk(id) || !adsAllowed()) return;
    if (window.PlaigroundPixel.ga4) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    var parent = document.head || document.documentElement;
    if (parent) parent.appendChild(script);
    window.gtag("js", new Date());
    window.gtag("config", id, { send_page_view: false });
    window.PlaigroundPixel.ga4 = id;
  }

  function helperMetaId() {
    try {
      if (window.PlaigroundMetaPixel && typeof window.PlaigroundMetaPixel.pixelId === "function") {
        return String(window.PlaigroundMetaPixel.pixelId() || "").trim();
      }
    } catch (err) {}
    return "";
  }

  function loadMetaHelper(done) {
    if (window.PlaigroundMetaPixel) {
      done();
      return;
    }
    var existing = document.querySelector && document.querySelector('script[src*="meta-pixel.js"]');
    if (existing) {
      existing.addEventListener("load", done);
      existing.addEventListener("error", done);
      return;
    }
    if (!document.createElement) {
      done();
      return;
    }
    var script = document.createElement("script");
    script.src = "/meta-pixel.js?v=20261222ads";
    script.async = false;
    script.onload = done;
    script.onerror = done;
    (document.head || document.documentElement).appendChild(script);
  }

  function loadAdsPixels() {
    if (!adsAllowed()) return;
    function apply(data) {
      data = data || {};
      var helperId = helperMetaId();
      var meta = "";
      if (window.PlaigroundMetaPixel) meta = helperId;
      else meta = pixelIdOk(data.pixel_id) ? String(data.pixel_id).trim() : META_FALLBACK;
      var ga4 = ga4IdOk(data.ga4_measurement_id) ? String(data.ga4_measurement_id).trim() : GA4_FALLBACK;
      if (pixelIdOk(meta)) injectMetaPixel(meta);
      if (tiktokIdOk(data.tiktok_pixel_id)) injectTikTokPixel(data.tiktok_pixel_id);
      if (ga4IdOk(ga4)) injectGa4(ga4);
      watchPixelRoutes();
      trackPageView();
      consumeSignupPixel();
      drainPixelQueue();
    }
    function afterHelper() {
      if (!window.fetch) {
        apply({});
        return;
      }
      fetch("/api/auth/pixel", { credentials: "same-origin", headers: { Accept: "application/json" } })
        .then(function (res) {
          return res.json().catch(function () { return {}; });
        })
        .then(apply)
        .catch(function () { apply({}); });
    }
    loadMetaHelper(afterHelper);
  }
  /* end-launch-pixels */

  loadAdsPixels();
})();

(function () {
  if (window.PLAI_FLOW_MENU_ONLY) return;
  if (!document || !document.head || !document.createElement) return;
  function add(src, id, immediate) {
    if (id && document.getElementById(id)) return;
    var script = document.createElement('script');
    if (id) script.id = id;
    script.src = src;
    script.async = !immediate;
    if (immediate) script.async = false;
    document.head.appendChild(script);
  }
  if (!window.PlaigroundEvents) add('/product-events.js?v=20261014pixels', 'plaiground-events', true);
  add('/_vercel/insights/script.js', 'vercel-insights', false);
})();

// Vercel Web Analytics: queue, custom events, then the script, once per page.
(function () {
  try {
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    if (!document.querySelector('script[src*="/funnel-analytics.js"]')) {
      var events = document.createElement('script');
      events.src = '/funnel-analytics.js?v=20261222hobby';
      events.async = false;
      (document.head || document.documentElement).appendChild(events);
    }
    if (document.querySelector('script[src*="/_vercel/insights/script.js"]')) return;
    var s = document.createElement('script'); s.defer = true; s.src = '/_vercel/insights/script.js';
    (document.head || document.documentElement).appendChild(s);
  } catch (e) {}
})();

/* Small section mark beside the page title. Copy stays as written. */
(function () {
  var path = String((window.location && window.location.pathname) || "/");
  var file = path.split("/").filter(Boolean).pop() || "";
  var name = "";
  if (path === "/" || file === "index.html") name = "home";
  else if (/song-helper/.test(path)) name = "song-lab";
  else if (/publishing/.test(path)) name = "publishing";
  else if (/research/.test(path)) name = "research";
  else if (/destination|roadmap|release-week|already-released/.test(path)) name = "roadmap";
  else if (/charts|siqa/.test(path)) name = "siqa";
  else if (/(^|\/)(releases|upload|signup)(\.html)?$/.test(path)) name = "release";
  else if (/dashboard/.test(path)) name = "manage";
  if (!name || !document.querySelector) return;
  var h1 = document.querySelector("main h1, .page h1, .dest h1");
  if (!h1 || h1.getAttribute("data-section-mark")) return;
  h1.setAttribute("data-section-mark", name);
})();

/* Language switcher + translations. Loads after nav chrome is in place. */
(function () {
  if (!document || !document.createElement) return;
  function boot() {
    if (window.PlaigroundI18n && typeof window.PlaigroundI18n.init === "function") {
      window.PlaigroundI18n.init();
    }
  }
  if (window.PlaigroundI18n && window.PlaigroundI18nStrings) {
    boot();
    return;
  }
  var parent = document.head || document.documentElement;
  if (!parent || !parent.appendChild) return;
  function add(src, next) {
    var script = document.createElement("script");
    script.src = src;
    script.onload = next;
    parent.appendChild(script);
  }
  function loadPages() {
    if (window.PlaigroundI18nPages) add("/lib/i18n.js", boot);
    else add("/lib/i18n-pages.js", function () { add("/lib/i18n.js", boot); });
  }
  if (window.PlaigroundI18nStrings) loadPages();
  else add("/lib/i18n-strings.js", loadPages);
})();

/* Featured mini player on public listen pages. Hidden when the list is empty. */
(function () {
  if (!document || !document.createElement) return;
  var path = String((window.location && window.location.pathname) || "/");
  function blocked(p) {
    return /^\/(admin|login|upload|dashboard|settings|signup)(\.html)?(\/|$)/i.test(p);
  }
  function allowed(p) {
    p = String(p || "/").split("?")[0].replace(/\/+$/, "") || "/";
    if (blocked(p)) return false;
    if (/^\/releases(\.html)?$/i.test(p)) return true;
    if (p === "/blog" || p === "/blog.html" || p.indexOf("/blog/") === 0 || /^\/blog-[^/]+\.html$/i.test(p)) return true;
    if (/^\/artists(\.html)?$/i.test(p)) return true;
    if (p === "/charts" || p === "/charts.html" || p.indexOf("/charts/") === 0) return true;
    if (/^\/charts-(top-100|rnb|country|gospel)\.html$/i.test(p)) return true;
    return false;
  }
  if (!allowed(path)) return;
  var parent = document.head || document.documentElement;
  if (!parent || !parent.appendChild) return;
  if (!document.querySelector('link[href*="featured-player.css"]')) {
    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/featured-player.css";
    parent.appendChild(css);
  }
  function add(src, next) {
    var script = document.createElement("script");
    script.src = src;
    script.onload = next;
    parent.appendChild(script);
  }
  add("/lib/featured-player.js", function () {
    add("/featured-player.js");
  });
})();
