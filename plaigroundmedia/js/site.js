(function () {
  var config = window.PM_CONFIG || {};
  var pressEmail = config.PRESS_EMAIL || "press@plaigroundmedia.com";
  var correctionsEmail = config.CORRECTIONS_EMAIL || pressEmail;

  function fillEmail(selector, email) {
    document.querySelectorAll(selector).forEach(function (node) {
      if (node.tagName === "A") {
        node.setAttribute("href", "mailto:" + email);
        if (!node.getAttribute("data-keep-text")) {
          node.textContent = email;
        }
      } else {
        node.textContent = email;
      }
    });
  }

  fillEmail("[data-press-email]", pressEmail);
  fillEmail("[data-corrections-email]", correctionsEmail);

  if (config.SHOW_CONFIRM_MARKERS === false) {
    document.documentElement.classList.add("hide-confirm-markers");
  }

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  var premieres = config.PREMIERES || {};
  document.querySelectorAll("[data-premiere]").forEach(function (slot) {
    var key = slot.getAttribute("data-premiere");
    var premiere = premieres[key];
    if (!premiere || !premiere.at || !premiere.youtubeId) return;
    if (Date.now() < Date.parse(premiere.at)) return;

    var iframe = document.createElement("iframe");
    iframe.src = "https://www.youtube-nocookie.com/embed/" + premiere.youtubeId;
    iframe.title = premiere.title || "Interview video";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allow = "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    slot.innerHTML = "";
    slot.classList.add("is-live");
    slot.appendChild(iframe);
  });

  var filterButtons = document.querySelectorAll("[data-filter]");
  var archiveItems = document.querySelectorAll("[data-event]");
  if (filterButtons.length && archiveItems.length) {
    filterButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var value = button.getAttribute("data-filter");
        filterButtons.forEach(function (other) {
          other.setAttribute("aria-pressed", other === button ? "true" : "false");
        });
        archiveItems.forEach(function (item) {
          var show = value === "all" || item.getAttribute("data-event") === value;
          item.hidden = !show;
        });
        document.querySelectorAll(".archive-list").forEach(function (list) {
          var anyVisible = Array.prototype.some.call(list.querySelectorAll("[data-event]"), function (item) {
            return !item.hidden;
          });
          list.hidden = !anyVisible;
          var heading = list.previousElementSibling;
          if (heading && heading.classList.contains("section-kicker")) {
            heading.hidden = !anyVisible;
          }
        });
      });
    });
  }

  var printBtn = document.querySelector("[data-print-kit]");
  if (printBtn) {
    printBtn.addEventListener("click", function () {
      window.print();
    });
  }
})();
