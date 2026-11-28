(function () {
  "use strict";

  var motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduceMotion = motionPreference.matches;
  var layers = Array.prototype.slice.call(document.querySelectorAll("[data-scroll-speed]"));
  var progressBar = document.querySelector("[data-scroll-progress]");
  var parallaxItems = [];
  var textItems = [];
  var ticking = false;

  /*
   * Text layers: each group gets its own depth and a small entrance
   * offset. The values are intentionally different so headings, copy
   * and support content travel at different speeds while scrolling.
   */
  var textLayers = [
    { selector: ".section__eyebrow", speed: -0.2 },
    { selector: ".section__title", speed: -0.2 },
    { selector: ".section__description", speed: -0.2 },
    { selector: ".projects-hero__title", speed: -0.2 },
    { selector: ".project-heading", speed: -0.22 },
    { selector: ".showcase__content", speed: -0.12 },
    { selector: ".stack > li", speed: -0.2 },
    { selector: ".cta", speed: -0.16 },
    { selector: ".project-meta", speed: -0.12 },
    { selector: ".project-intro .hero__lead", speed: -0.1 },
    { selector: ".feature-grid > li", speed: -0.08 },
    { selector: ".steps > li", speed: -0.1 },
    { selector: ".roadmap > li", speed: -0.06 },
    { selector: ".project-grid > li", speed: 0 }
  ];

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function prepareTextLayers() {
    if (reduceMotion) return;

    textLayers.forEach(function (config) {
      var nodes = document.querySelectorAll(config.selector);
      Array.prototype.forEach.call(nodes, function (node) {
        if (node.closest(".motion-message, .project-message")) return;
        if (node.classList.contains("scroll-text")) return;

        node.classList.add("scroll-text");
        if (config.speed) {
          node.setAttribute("data-parallax", String(config.speed));
        }

        var index = 0;
        var parent = node.parentElement;
        if (parent) {
          var siblings = Array.prototype.filter.call(parent.children, function (child) {
            return child.classList && child.classList.contains("scroll-text");
          });
          index = siblings.indexOf(node);
        }
        node.style.setProperty("--reveal-delay", Math.min(Math.max(index, 0), 4) * 80 + "ms");
        textItems.push(node);
      });
    });

    if (!textItems.length) return;

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
      );

      textItems.forEach(function (item) {
        var rect = item.getBoundingClientRect();
        var viewport = window.innerHeight || 0;
        if (rect.top < viewport * 0.92 && rect.bottom > 0) {
          item.classList.add("is-visible");
        } else {
          observer.observe(item);
        }
      });
    } else {
      textItems.forEach(function (item) {
        item.classList.add("is-visible");
      });
    }
  }

  function prepareProjectWord() {
    var intros = document.querySelectorAll(".project-intro");
    Array.prototype.forEach.call(intros, function (intro) {
      if (intro.getAttribute("data-word")) return;
      var title = intro.querySelector(".project-hero__title");
      if (title) {
        intro.setAttribute("data-word", title.textContent.trim());
      }
    });
  }

  function collectParallaxItems() {
    parallaxItems = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  }

  function update() {
    var y = window.scrollY || window.pageYOffset || 0;
    var viewport = window.innerHeight || 0;

    if (!reduceMotion) {
      var mobile = window.innerWidth < 768;
      var limit = mobile ? 92 : 188;

      /* Fallback for fast scrolls and anchor jumps: never leave passed copy hidden. */
      textItems.forEach(function (item) {
        if (item.classList.contains("is-visible")) return;
        var textRect = item.getBoundingClientRect();
        if (textRect.top < viewport * 0.92) {
          item.classList.add("is-visible");
        }
      });

      /* Read every position before writing styles: avoids layout thrashing. */
      var positions = [];
      parallaxItems.forEach(function (item) {
        var rect = item.getBoundingClientRect();
        if (rect.bottom < -260 || rect.top > viewport + 260) return;
        positions.push({
          item: item,
          rect: rect,
          speed: parseFloat(item.getAttribute("data-parallax")) || 0
        });
      });

      positions.forEach(function (entry) {
        var center = entry.rect.top + entry.rect.height / 2 - viewport / 2;
        var offset = clamp(-center / viewport, -0.65, 0.65) * limit * entry.speed / 0.65;
        entry.item.style.setProperty("--parallax", offset.toFixed(1) + "px");
      });

      layers.forEach(function (layer) {
        var speed = parseFloat(layer.getAttribute("data-scroll-speed")) || 0;
        layer.style.transform = "translate3d(0, " + (y * speed).toFixed(1) + "px, 0)";
      });
    }

    if (progressBar) {
      var total = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.transform = "scaleX(" + (total > 0 ? clamp(y / total, 0, 1) : 0) + ")";
    }

    ticking = false;
  }

  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  function onMotionPreferenceChange() {
    reduceMotion = motionPreference.matches;
    if (reduceMotion) {
      parallaxItems.forEach(function (item) {
        item.style.removeProperty("--parallax");
      });
      layers.forEach(function (layer) {
        layer.style.removeProperty("transform");
      });
      textItems.forEach(function (item) {
        item.classList.add("is-visible");
      });
    }
    requestUpdate();
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  if (motionPreference.addEventListener) {
    motionPreference.addEventListener("change", onMotionPreferenceChange);
  } else if (motionPreference.addListener) {
    motionPreference.addListener(onMotionPreferenceChange);
  }

  prepareProjectWord();
  prepareTextLayers();
  collectParallaxItems();
  update();

  var revealItems = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (revealItems.length) {
    if ("IntersectionObserver" in window && !reduceMotion) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }
      );
      revealItems.forEach(function (item) {
        observer.observe(item);
      });
    } else {
      revealItems.forEach(function (item) {
        item.classList.add("is-visible");
      });
    }
  }
})();
