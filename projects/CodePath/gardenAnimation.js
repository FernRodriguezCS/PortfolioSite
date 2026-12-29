(() => {
  const stage = document.querySelector('.garden');
  const canvas = stage.querySelector('canvas');
  const T = window.THREE;
  if (!T || !window.buildGarden) return;

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return;
  }
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-7, 7, 7, -7, .2, 70);
  const { model: garden, scarf, aura } = buildGarden(T);
  scene.add(garden, new T.HemisphereLight(0xffecf2, 0x9480fc, 1.85));
  function light(color, power, x, y, z) {
    const sun = new T.DirectionalLight(color, power);
    sun.position.set(x, y, z);
    scene.add(sun);
  }
  light(0xffd593, 2.26, -7, 8, 5);
  light(0xff976a, 3.2, 3, 4, -5);
  light(0xcabaff, .93, 4, .45, 4);

  // Wind-blown blossom petals pass both in front of and behind the island.
  const petals = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({color: 0xffafbf}), 80);
  const dummy = new T.Object3D();
  petals.frustumCulled = false;
  scene.add(petals);
  const { position, uv } = scarf.geometry.attributes;
  position.setUsage(T.DynamicDrawUsage);
  function wind(t) {
    // Pin the scarf to its knot. A wave travels toward its notched end.
    for (let i = 0; i < position.count; i++) {
      const v = uv.getY(i), u = uv.getX(i);
      const distance = u - (v === .5 ? .105 * u ** 7 : 0);
      const wave = 7 * distance - 3.45 * t;
      position.setXYZ(i,
        .26 + 1.82 * distance,
        .89 + .415 * distance + (v - .5) * (.254 - .055 * u) + .196 * u * Math.sin(wave),
        -.125 - .24 * distance + .15 * u * Math.cos(wave * .75 + v));
    }
    position.needsUpdate = true;
    aura.opacity = .92 + .05 * Math.sin(t * 2.2) + .03 * Math.sin(t * 4.6);
    for (let i = 0; i < petals.count; i++) {
      const p = (i * .618 + t * (.025 + i % 5 * .003)) % 1;
      const angle = i * 17.3 + p * 5;
      const size = (.018 + (i % 7) * .011) * Math.sin(p * Math.PI);
      dummy.position.set(6.6 * Math.sin(angle), 4.5 - 10 * p + Math.cos(angle * 2), 6.6 * Math.cos(angle));
      dummy.rotation.set(t + i, t * .5, angle * 2);
      dummy.scale.set(size * 1.4, size * .68, size * .37);
      dummy.updateMatrix();
      petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let angle = .41, aim = angle, tilt = .3, time = 0;
  let frame = 0, last = 0, drag, visible = true, lost = false;
  function paint() {
    const progress = motion.matches ? 0 : Math.min(1, Math.max(0, scrollY / innerHeight));
    const yaw = angle + Math.sin(time * .36) * .076 + progress * 1.72;
    const elevation = tilt + progress * .33;
    camera.position.set(25 * Math.sin(yaw), .32 + 25 * Math.tan(elevation), 25 * Math.cos(yaw));
    camera.lookAt(0, .32, 0);
    garden.position.y = Math.sin(time * 1.04) * .115;
    wind(time + 6 * progress);
    renderer.render(scene, camera);
  }

  function tick(now) {
    frame = 0;
    if (!visible || lost || document.hidden) return;
    if (motion.matches) {
      angle = aim;
      paint();
      return;
    }
    if (now - last >= 15 || drag) {
      const delta = Math.min(.065, (now - last) / 1000);
      time += delta;
      angle += (aim - angle) * (1 - Math.exp(-9 * delta));
      last = now;
      paint();
    }
    wake();
  }
  function wake() {
    if (!frame && !lost && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const width = stage.clientWidth, height = stage.clientHeight;
    if (!width || !height || lost) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(width, height, false);
    const halfHeight = Math.max(7.12, 6.37 * height / width);
    camera.left = -(camera.right = halfHeight * width / height);
    camera.bottom = -(camera.top = halfHeight);
    camera.updateProjectionMatrix();
    paint();
    stage.classList.add('ready');
    wake();
  }

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { x: event.clientX, y: event.clientY, angle: aim, tilt };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || !event.isPrimary) return;
    aim = drag.angle - (event.clientX - drag.x) / stage.clientWidth * 5;
    tilt = Math.min(.62, Math.max(.04, drag.tilt + (event.clientY - drag.y) * .003));
    wake();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') {
      aim = .41;
      tilt = .3;
    } else aim += event.key === 'ArrowLeft' ? .32 : -.32;
    wake();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    stage.classList.remove('ready');
    canvas.tabIndex = -1;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    canvas.tabIndex = 0;
    resize();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    }).observe(stage);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize', resize);
  motion.addEventListener('change', wake);
  document.addEventListener('visibilitychange', wake);
  resize();
  canvas.tabIndex = 0;
})();
