// The thumbnail links work on their own. Upgrade them to a gallery when possible.
(() => {
  const gallery = document.querySelector(".gallery");
  const viewer = gallery.querySelector("#viewer");
  if (typeof viewer.showModal !== "function") return;

  const links = [...gallery.querySelectorAll(".screen")];
  const frame = gallery.querySelector(".frame");
  const preview = frame.querySelector("img");
  const fullSize = viewer.querySelector("img");
  const caption = frame.querySelector(".caption");
  const counter = frame.querySelector(".counter");
  const viewerCaption = viewer.querySelector(".viewer-caption");
  let current = 0;

  function show(index) {
    links[current].removeAttribute("aria-current");
    current = (index + links.length) % links.length;
    const link = links[current];
    link.setAttribute("aria-current", "true");

    preview.src = link.href;
    preview.alt = link.querySelector("img").alt;
    caption.textContent = link.dataset.caption;
    counter.textContent = (current + 1) + " / " + links.length;

    if (viewer.open) {
      fullSize.src = preview.src;
      fullSize.alt = preview.alt;
      viewerCaption.textContent = caption.textContent + " (" + counter.textContent + ")";
    }
  }

  links.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(index);
    });
  });

  frame.querySelector(".enlarge").addEventListener("click", () => {
    viewer.showModal();
    show(current);
  });
  viewer.querySelector(".close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });

  gallery.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => show(current + Number(button.dataset.step)));
  });
  gallery.addEventListener("keydown", (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    show(current + (event.key === "ArrowLeft" ? -1 : 1));
    if (event.target.closest(".screen")) links[current].focus({ preventScroll: true });
  });

  // Ignore pinches and predominantly vertical gestures so the page can scroll.
  for (const surface of [frame.querySelector(".enlarge"), fullSize]) {
    let start;
    surface.addEventListener("touchstart", (event) => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    surface.addEventListener("touchend", (event) => {
      if (!start) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < Math.max(42, Math.abs(dy) * 1.5)) return;
      event.preventDefault();
      show(current + (dx < 0 ? 1 : -1));
    }, { passive: false });
  }

  show(0);
  frame.hidden = false;
  gallery.querySelector(".gallery-controls").hidden = false;
  gallery.classList.add("gallery-ready");
})();
