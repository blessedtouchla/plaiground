/* PLAIGROUND Media coverage list.
   Add a new piece here. The page reads this array and nothing else. */
window.PLAIGROUND_MEDIA_COVERAGE = [
  {
    date: "2026-12-11",
    dateLabel: "Dec 11, 2026",
    title: "AI International Film Festival Hollywood preview",
    href: "https://www.instagram.com/plaigroundmedia/reel/Dg0DGsmoZBo/",
    kind: "Instagram"
  },
  {
    date: "2026-12-11",
    dateLabel: "Dec 11, 2026",
    title: "Your film deserves the big screen",
    href: "https://www.youtube.com/shorts/YDflS3aJsR8",
    kind: "YouTube"
  },
  {
    date: "2026-12-09",
    dateLabel: "Dec 9, 2026",
    title: "Wait, That Used AI? Week 1: Emilia Pérez and The Brutalist",
    href: "https://www.wannaplai.com/blog/wait-that-used-ai-week-1",
    kind: "Article"
  },
  {
    date: "2026-12-09",
    dateLabel: "Dec 9, 2026",
    title: "KAIX 2026 screenings",
    href: "https://www.instagram.com/reel/DgwEolqo_X2/",
    kind: "Instagram"
  },
  {
    date: "2026-12-09",
    dateLabel: "Dec 9, 2026",
    title: "AI Film Festival Japan",
    href: "https://www.instagram.com/reel/DgwGq0qzkvU/",
    kind: "Instagram"
  },
  {
    date: "2026-12-08",
    dateLabel: "Dec 8, 2026",
    title: "Congratulations, KAIX 2026 creators",
    href: "https://www.wannaplai.com/blog/kaix-2026-song",
    kind: "Article"
  }
];

(function () {
  var list = document.getElementById("coverage-list");
  var items = window.PLAIGROUND_MEDIA_COVERAGE || [];
  if (!list || !items.length) return;
  list.innerHTML = "";
  items.forEach(function (item) {
    var li = document.createElement("li");
    li.className = "media-coverage-item";
    var meta = document.createElement("p");
    meta.className = "media-coverage-meta";
    meta.textContent = item.dateLabel + " · " + item.kind;
    var title = document.createElement("h3");
    var link = document.createElement("a");
    link.href = item.href;
    link.textContent = item.title;
    if (/^https?:\/\//.test(item.href) && item.href.indexOf("wannaplai.com") === -1) {
      link.target = "_blank";
      link.rel = "noopener";
    }
    title.appendChild(link);
    li.appendChild(meta);
    li.appendChild(title);
    list.appendChild(li);
  });
})();
