/* Progressive motion layer for Bloody Rails.
 * Gallery behavior stays in bloody.js; all content remains visible without JS or Lenis.
 */
(() => {
  const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const hero = document.querySelector(".hero");
  const storm = document.querySelector(".storm");
  const crossing = document.querySelector(".crossing");
  const releasePath = document.querySelector(".release-path");
  const ladderStops = releasePath ? [...releasePath.querySelectorAll("li")] : [];
  const timeline = document.querySelector(".project-timeline");
  const timelineItems = timeline ? [...timeline.querySelectorAll("li")] : [];
  const coverArt = document.querySelector(".cover-art");
  const previewImg = document.querySelector(".frame .crop img");

  const revealTargets = [
    ...document.querySelectorAll(".case-copy, .gallery, .controls-panel > h3"),
    ...document.querySelectorAll(".controls-list > div"),
    ...document.querySelectorAll(".contribution-copy > *, .workflow > h3"),
    ...document.querySelectorAll(".timeline-intro > h2, .cover-art"),
    ...document.querySelectorAll(".timeline-section .project-timeline > li"),
    ...document.querySelectorAll(".credits-section > .crest, .credits-section > h2, .credits-section > p"),
    ...document.querySelectorAll(".credits-list > li"),
  ];

  // Assign stagger indices inside grouped lists so reveals cascade cleanly.
  document.querySelectorAll(".controls-list > div").forEach((el, i) => {
    el.style.setProperty("--stagger", String(i));
  });
  document.querySelectorAll(".credits-list > li").forEach((el, i) => {
    el.style.setProperty("--stagger", String(i));
  });

  let lenis = null;
  let revealObserver = null;
  let loopObserver = null;
  let frameObserver = null;
  let rafId = 0;
  let active = false;

  // Smoothly interpolated progress value for the horizontal integration ladder.
  let ladderTarget = 1;
  let ladderCurrent = 0;
  let ladderSeen = false;

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  function setHeroProgress(vh) {
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    const span = Math.max(rect.height, vh, 1);
    const p = clamp01(-rect.top / span);
    hero.style.setProperty("--hero-scroll", p.toFixed(4));
  }

  function setCrossingJourney(vh) {
    if (!crossing) return;
    const rect = crossing.getBoundingClientRect();
    const total = vh + rect.height;
    const p = clamp01((vh - rect.top) / Math.max(total, 1));
    crossing.style.setProperty("--journey", p.toFixed(4));
  }

  function computeLadderTarget(vh) {
    if (!releasePath) return 1;
    const rect = releasePath.getBoundingClientRect();
    if (rect.top < vh * 0.92) ladderSeen = true;
    // Complete the bar from left to right cleanly across the mid-viewport scroll window.
    const start = vh * 0.94;
    const end = vh * 0.56;
    const p = clamp01((start - rect.top) / Math.max(start - end, 1));
    // Once seen in the upper half of viewport (or jumped directly past it), let it finish to MAIN.
    return Math.max(p, rect.bottom <= vh * 0.85 ? 1 : 0);
  }

  function applyLadder(value) {
    if (!releasePath) return;
    releasePath.style.setProperty("--ladder-progress", value.toFixed(4));
    const count = ladderStops.length;
    ladderStops.forEach((stop, i) => {
      const threshold = count <= 1 ? 0 : i / (count - 1);
      // Slight anticipation so each station node lights right as the bar meets its center.
      stop.classList.toggle("is-reached", value >= threshold - 0.015);
    });
  }

  function setTimelineProgress(vh) {
    if (!timelineItems.length) return;
    timelineItems.forEach((item, index) => {
      const rect = item.getBoundingClientRect();
      const gemReached = rect.top <= vh * 0.82;
      item.classList.toggle("is-reached", gemReached);
      if (index < timelineItems.length - 1) {
        const lineStart = vh * 0.8;
        const lineEnd = vh * 0.42;
        const span = Math.max(rect.height, 1);
        const lineProgress = clamp01((lineStart - rect.top) / Math.max(span, lineStart - lineEnd));
        item.style.setProperty("--line-p", lineProgress.toFixed(4));
      }
    });
  }

  function tickScroll() {
    rafId = 0;
    if (!active) return;

    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    setHeroProgress(vh);
    setCrossingJourney(vh);
    setTimelineProgress(vh);

    if (releasePath) {
      ladderTarget = computeLadderTarget(vh);
      if (ladderSeen) {
        const delta = ladderTarget - ladderCurrent;
        if (Math.abs(delta) > 0.002) {
          ladderCurrent += delta * 0.14;
          requestUpdate();
        } else {
          ladderCurrent = ladderTarget;
        }
      }
      applyLadder(ladderCurrent);
    }
  }

  function requestUpdate() {
    if (!active || rafId) return;
    rafId = window.requestAnimationFrame(tickScroll);
  }

  function handleVisibility() {
    document.documentElement.classList.toggle("page-hidden", document.hidden);
  }

  function stopMotion() {
    active = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener("scroll", requestUpdate);
    window.removeEventListener("resize", requestUpdate);
    document.removeEventListener("visibilitychange", handleVisibility);

    revealObserver?.disconnect();
    revealObserver = null;
    loopObserver?.disconnect();
    loopObserver = null;
    frameObserver?.disconnect();
    frameObserver = null;

    document.documentElement.classList.remove("br-motion-ready", "page-hidden");
    revealTargets.forEach((el) => {
      el.classList.remove("br-reveal", "is-visible");
    });
    [storm, crossing, coverArt].forEach((el) => el?.classList.remove("is-offscreen"));

    if (hero) hero.style.removeProperty("--hero-scroll");
    if (crossing) crossing.style.removeProperty("--journey");
    if (releasePath) {
      releasePath.style.removeProperty("--ladder-progress");
      ladderStops.forEach((s) => s.classList.remove("is-reached"));
    }
    timelineItems.forEach((item) => {
      item.style.removeProperty("--line-p");
      item.classList.remove("is-reached");
    });

    const previousLenis = lenis;
    lenis = null;
    try {
      previousLenis?.destroy();
    } catch {
      // Fall back silently to native scrolling.
    }
  }

  function startMotion() {
    stopMotion();
    if (motionQuery?.matches) return;

    active = true;
    ladderCurrent = 0;
    ladderSeen = false;

    if (typeof window.Lenis === "function") {
      try {
        lenis = new window.Lenis({ autoRaf: true, anchors: true });
        lenis.on?.("scroll", requestUpdate);
      } catch {
        lenis = null;
      }
    }

    // Re-trigger the crisp darkroom exposure animation when bloody.js swaps the active screenshot.
    if (previewImg && "MutationObserver" in window) {
      frameObserver = new MutationObserver(() => {
        previewImg.classList.remove("changing-frame");
        void previewImg.offsetWidth;
        previewImg.classList.add("changing-frame");
      });
      frameObserver.observe(previewImg, { attributes: true, attributeFilter: ["src"] });
    }

    // Pause offscreen ambient loops while keeping hero alive immediately from frame 1.
    if ("IntersectionObserver" in window) {
      try {
        loopObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
          });
        }, { rootMargin: "120px 0px" });
        [storm, crossing, coverArt].forEach((el) => {
          if (el) loopObserver.observe(el);
        });
      } catch {
        loopObserver?.disconnect();
        loopObserver = null;
      }

      try {
        const vh = window.innerHeight || 800;
        revealTargets.forEach((el) => {
          const rect = el.getBoundingClientRect();
          el.classList.add("br-reveal");
          if (rect.top < vh * 0.96) el.classList.add("is-visible");
        });
        document.documentElement.classList.add("br-motion-ready");

        revealObserver = new IntersectionObserver((entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        }, { threshold: 0, rootMargin: "0px 0px -36px 0px" });

        revealTargets.forEach((el) => {
          if (!el.classList.contains("is-visible")) revealObserver.observe(el);
        });
      } catch {
        revealObserver?.disconnect();
        revealObserver = null;
        document.documentElement.classList.remove("br-motion-ready");
        revealTargets.forEach((el) => el.classList.remove("br-reveal", "is-visible"));
      }
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    handleVisibility();
    requestUpdate();
  }

  if (motionQuery?.addEventListener) {
    motionQuery.addEventListener("change", startMotion);
  } else {
    motionQuery?.addListener?.(startMotion);
  }

  window.addEventListener("pagehide", stopMotion);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) startMotion();
  });

  startMotion();
})();
