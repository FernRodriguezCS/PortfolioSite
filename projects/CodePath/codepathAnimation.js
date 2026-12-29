(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.hero');
  const features = [...document.querySelectorAll('.question, .feature')];
  const mapLoop = document.querySelector('.map-preview video');
  const drawing = document.querySelector('.blueprint');
  const timeline = document.querySelector('.timeline');
  const stops = [...timeline.querySelectorAll('li')];
  const traveler = document.querySelector('.traveler');
  const stones = [...document.querySelectorAll('.stones circle')];
  const credits = document.querySelector('.credits');
  const clamp = value => Math.max(0, Math.min(1, value));
  let lenis;
  let frame = 0;
  let mapInView = !('IntersectionObserver' in window);

  function updateMapPlayback() {
    if (reduced.matches || !mapInView || document.hidden) {
      mapLoop.pause();
      return;
    }

    if (!mapLoop.hasAttribute('src')) mapLoop.src = mapLoop.dataset.src;
    // Keep the still visible if the browser blocks autoplay.
    mapLoop.play().catch(() => {});
  }

  function traceHistory(markers, sightline) {
    const distance = Math.min(sightline, markers.at(-1)) - markers[0];
    timeline.style.setProperty('--travel', Math.max(0, distance) + 'px');
    let current = 0;
    markers.forEach((top, i) => {
      const reached = top <= sightline;
      if (reached) current = i;
      stops[i].classList.toggle('reached', reached);
      stops[i].classList.toggle('current', reached && !(markers[i + 1] <= sightline));
      stones[i]?.classList.toggle('reached', reached);
    });

    // Start each jump near the end of a release note. Scrolling back retraces it.
    const start = stones[current];
    if (!start || !traveler) return;
    const end = stones[current + 1] || start;
    const span = (markers[current + 1] ?? Infinity) - markers[current];
    const t = clamp(((sightline - markers[current]) / span - .52) / .48);
    const x = start.cx.baseVal.value * (1 - t) + end.cx.baseVal.value * t;
    const y = start.cy.baseVal.value * (1 - t) + end.cy.baseVal.value * t - 80 * t * (1 - t);
    traveler.style.transform = `translate(${x}px, ${y}px)`;
  }

  function update() {
    frame = 0;
    const height = innerHeight;
    const landscape = hero.getBoundingClientRect();
    const panels = features.map(item => item.getBoundingClientRect());
    const diagram = drawing.getBoundingClientRect();
    const history = timeline.getBoundingClientRect();
    const markers = history.top < height && history.bottom > 0
      ? stops.map(stop => stop.getBoundingClientRect().top) : [];
    const footer = credits.getBoundingClientRect();

    if (landscape.bottom > 0) {
      const offset = Math.max(0, -landscape.top);
      hero.style.setProperty('--drift', offset + 'px');
      hero.style.setProperty('--forest-scale', 1 + .16 * offset / landscape.height);
    }
    panels.forEach(({ top, bottom }, i) => {
      if (top > height || bottom < 0) return;
      // Measure the stationary figure, animate only its children.
      const remaining = clamp((top / height - .32) / .68);
      features[i].style.setProperty('--arrival', remaining * remaining);
    });
    if (diagram.top < height && diagram.bottom > 0) {
      const progress = clamp((height - diagram.top) / (height * .5 + diagram.height * .42));
      const spread = 19 - 76 * (1 - progress) ** 2;
      drawing.style.setProperty('--spread', spread + 'px');
      drawing.style.setProperty('--route-scale', 1 + spread / 166);
    }
    if (markers.length) traceHistory(markers, height * .55);
    if (footer.top < height) {
      credits.style.setProperty('--rise', clamp(1 - (height - footer.top) / footer.height));
    }
  }

  function schedule() {
    if (!frame && !reduced.matches) frame = requestAnimationFrame(update);
  }

  function setMotion() {
    root.classList.toggle('motion-ready', !reduced.matches);
    updateMapPlayback();
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      traveler?.style.removeProperty('transform');
      lenis?.destroy();
      lenis = null;
      return;
    }

    // Keep touch and anchor navigation native, including when Lenis is absent.
    if (!lenis && typeof window.Lenis === 'function') {
      try {
        lenis = new window.Lenis({ autoRaf: true, lerp: .13 });
      } catch {
        // Native scroll events drive the same scenes.
      }
    }
    schedule();
  }

  mapLoop.addEventListener('playing', () => mapLoop.classList.add('is-playing'));
  mapLoop.addEventListener('error', () => mapLoop.classList.remove('is-playing'));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      mapInView = entry.isIntersecting;
      updateMapPlayback();
    }).observe(mapLoop.parentElement);
  }
  document.addEventListener('visibilitychange', updateMapPlayback);
  reduced.addEventListener('change', setMotion);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  addEventListener('pageshow', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  setMotion();
})();
