(function () {
  var config = window.PM_CONFIG || {};
  var pressEmail = config.PRESS_EMAIL || "emailplaiground@gmail.com";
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

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function hideBrokenThumb(img) {
    var media = img.closest(".story-media, .hero-clip-frame");
    if (media) media.classList.add("is-fallback");
    img.remove();
  }

  document.querySelectorAll("[data-yt-thumb]").forEach(function (img) {
    function checkThumb() {
      // YouTube returns a 120x90 grey placeholder with HTTP 404 for private videos.
      if (!img.naturalWidth || img.naturalWidth <= 120) hideBrokenThumb(img);
    }
    img.addEventListener("error", function () {
      hideBrokenThumb(img);
    });
    img.addEventListener("load", checkThumb);
    if (img.complete) checkThumb();
  });

  document.querySelectorAll("[data-play-clip]").forEach(function (button) {
    button.addEventListener("click", function () {
      var frame = button.closest(".hero-clip-frame");
      if (!frame) return;
      var id = button.getAttribute("data-play-clip");
      var title = button.getAttribute("data-play-title") || "Interview video";
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube.com/embed/" + id + "?autoplay=1&rel=0";
      iframe.title = title;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      frame.innerHTML = "";
      frame.appendChild(iframe);
    });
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
