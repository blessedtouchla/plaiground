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

  var latestList = document.querySelector("[data-latest-list]");
  var pieces = window.PM_PIECES || [];
  if (latestList && pieces.length) {
    latestList.innerHTML = "";
    pieces.forEach(function (piece) {
      var item = document.createElement("li");
      item.className = "latest-item";
      var link = document.createElement("a");
      link.href = piece.href;
      var meta = document.createElement("p");
      meta.className = "meta";
      meta.textContent = piece.dateLabel + " · " + piece.section;
      var title = document.createElement("h2");
      title.textContent = piece.title;
      link.appendChild(meta);
      link.appendChild(title);
      item.appendChild(link);
      latestList.appendChild(item);
    });
  }

  var authorList = document.querySelector("[data-author-pieces]");
  if (authorList && pieces.length) {
    var authorKey = authorList.getAttribute("data-author-pieces");
    var prefix = authorList.getAttribute("data-href-prefix") || "";
    authorList.innerHTML = "";
    pieces.forEach(function (piece) {
      if (piece.author !== authorKey && piece.video !== authorKey) return;
      var item = document.createElement("li");
      var link = document.createElement("a");
      link.href = prefix + piece.href;
      link.textContent = piece.title;
      var meta = document.createElement("p");
      meta.className = "meta";
      meta.textContent = piece.dateLabel + " · " + piece.section;
      item.appendChild(meta);
      item.appendChild(link);
      authorList.appendChild(item);
    });
  }

  var printBtn = document.querySelector("[data-print-kit]");
  if (printBtn) {
    printBtn.addEventListener("click", function () {
      window.print();
    });
  }

  var demoVideos = document.querySelectorAll("video[data-demo]");
  if (demoVideos.length) {
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function silence(video) {
      video.muted = true;
      video.defaultMuted = true;
      video.volume = 0;
      video.setAttribute("muted", "");
    }

    function attachSource(video) {
      if (video.getAttribute("src") || video.dataset.loaded === "true") return;
      var src = video.getAttribute("data-src");
      if (!src) return;
      video.src = src;
      video.dataset.loaded = "true";
    }

    demoVideos.forEach(function (video) {
      silence(video);
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.loop = true;
      if (reduceMotion) {
        video.removeAttribute("autoplay");
        video.pause();
      }
    });

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            var video = entry.target;
            silence(video);
            if (entry.isIntersecting) {
              attachSource(video);
              if (!reduceMotion) {
                var playAttempt = video.play();
                if (playAttempt && typeof playAttempt.catch === "function") {
                  playAttempt.catch(function () {});
                }
              }
            } else if (!video.paused) {
              video.pause();
            }
          });
        },
        { rootMargin: "120px 0px", threshold: 0.2 }
      );
      demoVideos.forEach(function (video) {
        observer.observe(video);
      });
    } else {
      demoVideos.forEach(function (video) {
        attachSource(video);
        if (!reduceMotion) {
          var playAttempt = video.play();
          if (playAttempt && typeof playAttempt.catch === "function") {
            playAttempt.catch(function () {});
          }
        }
      });
    }
  }
})();
