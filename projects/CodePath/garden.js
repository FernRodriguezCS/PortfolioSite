// A small, self-contained model of the garden. All geometry is local to the
// illustration. There is no roster, API connection, or data-driven placement.
function buildGarden(T) {
  const { sin, cos, PI } = Math;
  const tau = PI * 2;
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  let seed = 54;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = colors => colors[Math.floor(random() * colors.length)];
  const model = new T.Group();
  const solids = new T.Group();
  const paint = new Map();
  const flares = [];
  const cube = new T.BoxGeometry();
  const stone = new T.DodecahedronGeometry(1);
  const ball = new T.IcosahedronGeometry(1, 1);
  const post = new T.CylinderGeometry(1, 1, 1, 8);
  const round = new T.SphereGeometry(1, 32, 20);
  const twig = new T.CylinderGeometry(.44, 1, 1, 6);
  const cone = new T.ConeGeometry(1, 1, 8);
  const up = vec(0, 1, 0);
  const red = 0xd83d28, vermilion = 0xff5933, timber = 0x75253a;
  const gold = 0xffab39, black = 0x18213f, tile = 0x233960;
  const light = 0xffdf84, stoneBlue = 0x52577c;
  const ink = 0x08152c, jade = 0x00c79e, mint = 0x64ffdf;

  function group(parent, x, y, z, turn = 0, size = 1) {
    const obj = new T.Group();
    obj.position.set(x, y, z);
    obj.rotation.y = turn;
    obj.scale.setScalar(size);
    parent.add(obj);
    return obj;
  }

  function add(parent, shape, color, x, y, z, width = 1, height = 1, depth = 1) {
    if (!paint.has(color)) paint.set(color, new T.MeshBasicMaterial({ color }));
    const mesh = new T.Mesh(shape, paint.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    parent.add(mesh);
    return mesh;
  }

  const box = (p, ...args) => add(p, cube, ...args);
  const rock = (p, color, x, y, z, a, b, c) => {
    const obj = add(p, stone, color, x, y, z, a, b, c);
    obj.rotation.set(random() * .4, random() * tau, random() * .36);
    return obj;
  };
  const pole = (p, color, x, y, z, r, h) => add(p, post, color, x, y, z, r, h, r);

  function beam(p, color, a, b, r, branch = false) {
    const start = vec(...a), end = vec(...b);
    const mid = start.clone().lerp(end, .5);
    const obj = add(p, branch ? twig : post, color, ...mid, r, start.distanceTo(end) + .012, r);
    obj.quaternion.setFromUnitVectors(up, end.sub(start).normalize());
  }

  function lantern(p, x, y, z, size = 1) {
    const g = group(p, x, y, z, 0, size);
    pole(g, black, 0, .23, 0, .08, .18);
    pole(g, gold, 0, -.24, 0, .07, .16);
    add(g, ball, 0xff7125, 0, 0, 0, .18, .23, .18);
    pole(g, light, 0, 0, 0, .179, .18);
    for (const s of [-1, 1]) pole(g, red, 0, s * .14, 0, .155, .025);
    flares.push(g);
  }

  function pine(p, x, y, z, h) {
    const g = group(p, x, y, z, random() * tau, h);
    pole(g, black, 0, .27, 0, .036, .54);
    [0x103953, 0x12616a, 0x218577, 0x46ae88].forEach((c, i) => {
      const r = .28 - i * .05;
      add(g, cone, c, 0, .37 + i * .158, 0, r, .45 - i * .028, r);
    });
  }

  function blossomTree(p, x, z, size, turn) {
    const g = group(p, x, .05, z, turn, size);
    const wood = 0x462344;
    beam(g, wood, [0, -.2, 0], [-.32, 1.23, 0], .25, true);
    beam(g, wood, [-.32, 1.12, 0], [.32, 2.03, .18], .15, true);
    const clusters = [
      [-1.06, 1.66, .08, .8], [-.47, 2.19, -.29, .92], [.66, 1.75, .27, .78],
      [1.24, 2.08, -.03, .68], [.22, 2.75, .12, 1], [-.28, 1.79, .7, .61]
    ];
    for (const [cx, cy, cz, r] of clusters) {
      const start = [-.24, 1.1, 0], bend = [cx * .8, cy - .55, cz * .82];
      beam(g, wood, start, bend, .085, true);
      beam(g, wood, bend, [cx, cy, cz], .054, true);
      rock(g, 0xda407b, cx, cy - .15, cz, r, r * .54, r * .79);
      for (let i = 0; i < 32; i++) {
        const a = i * 2.4, d = random() ** .45, w = (.14 + random() * .32) * r;
        const color = d < .53 ? pick([0xffc5b9, 0xff99a0]) : pick([0xff7794, 0xfa5583, 0xff9da6]);
        rock(g, color, cx + cos(a) * d * r, cy + (.48 - d * d * .58) * r, cz + sin(a) * d * r * .79, w, w * .74, w);
      }
    }
  }

  // Sample each upturned eave along both axes, then run tile ribs across it.
  function roof(p, y, size) {
    const g = group(p, 0, y, 0, 0, size);
    for (let side = 0; side < 4; side++) {
      const face = group(g, 0, 0, 0, side * PI / 2);
      const at = (u, v) => {
        const z = .15 + 1.89 * v;
        return [u * z, 1.18 * (1 - v) ** 2 + .38 * u ** 4 * v ** 2, z];
      };
      const coords = [];
      for (let i = -8; i < 8; i++) {
        const u = i / 8, next = (i + 1) / 8;
        for (let j = 0; j < 6; j++) {
          const v = j / 6, end = (j + 1) / 6;
          const a = at(u, v), b = at(next, v), c = at(next, end), d = at(u, end);
          coords.push(...a, ...d, ...b, ...b, ...d, ...c);
          beam(face, i === -8 ? 0x409baa : 0x2d5b84, a, d, i === -8 ? .06 : .026);
        }
        const a = at(u, 1), b = at(next, 1);
        for (const [offset, color, r] of [[-.12, timber, .106], [-.061, gold, .048], [.02, ink, .078]]) {
          beam(face, color, [a[0], a[1] + offset, a[2]], [b[0], b[1] + offset, b[2]], r);
        }
        beam(face, mint, [a[0], a[1] + .036, a[2] + .07], [b[0], b[1] + .036, b[2] + .07], .019);
        if (i % 2 === 0) add(face, ball, gold, a[0], a[1], a[2] + .075, .035, .035, .028);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
      geo.computeVertexNormals();
      add(face, geo, tile, 0, 0, 0);
      beam(face, black, [2, .31, 2], [2.21, .66, 2.21], .095, true);
      add(face, ball, gold, 2.21, .66, 2.21, .07, .07, .07);
    }
    box(g, black, 0, -.12, 0, 3.36, .18, 3.36);
  }

  // A lacquered code crest hangs over each entrance.
  function crest(parent, x, y, z, size) {
    const g = group(parent, x, y, z, 0, size);
    pole(g, gold, 0, 0, 0, .52, .12).rotation.x = PI / 2;
    pole(g, ink, 0, 0, .065, .47, .07).rotation.x = PI / 2;
    for (const s of [-1, 1]) {
      beam(g, mint, [s * .18, .13, .115], [s * .32, 0, .115], .035);
      beam(g, mint, [s * .18, -.13, .115], [s * .32, 0, .115], .035);
    }
    beam(g, 0xfff2bb, [-.064, -.19, .115], [.064, .19, .115], .037);
  }

  function dojo(p) {
    const g = group(p, .1, .17, -.86, -.08);
    box(g, stoneBlue, 0, .15, 0, 3.53, .36, 3.53);
    for (let i = 0; i < 4; i++) {
      box(g, i % 2 ? 0x9b8792 : 0xc5abaa, 0, .05 + .09 * i, 2.15 - .16 * i, 1.22, .105, .34);
    }
    function floor(y, size, base) {
      const level = group(g, 0, y, 0, 0, size);
      box(level, timber, 0, .06, 0, 3.67, .16, 3.67);
      box(level, red, 0, .15, 0, 3.72, .06, 3.72);
      for (let i = 0; i < 4; i++) {
        const wall = group(level, 0, .16, 0, i * PI / 2);
        box(wall, 0xb73326, 0, .65, 1.25, 2.65, 1.33, .18);
        if (!base && size > .5) crest(wall, 0, .86, 1.65, 1.12);
        for (let bay = -1; bay <= 1; bay++) {
          const x = bay * .83;
          box(wall, 0xffac3f, x, .68, 1.35, .68, .98, .035);
          for (const dx of [-.19, 0, .19]) box(wall, timber, x + dx, .68, 1.38, .022, .99, .03);
          for (const dy of [-.32, .21]) box(wall, timber, x, .68 + dy, 1.38, .72, .035, .03);
        }
        for (const x of [-1.47, -.438, .438, 1.47]) {
          box(wall, timber, x, .68, 1.48, .128, 1.37, .13);
          box(wall, vermilion, x, .68, 1.56, .095, 1.37, .05);
          box(wall, gold, x, .17, 1.57, .12, .065, .072);
          box(wall, red, x, 1.16, 1.49, .35, .13, .34);
        }
        for (const x of [-1.72, 1.72]) {
          lantern(wall, x, .8, 1.26, .92);
          box(wall, black, x, 1.16, 1.26, .025, .46, .025);
        }
        for (const s of [-1, 1]) {
          const gap = base && !i ? .6 : 0;
          for (let k = 0; k < 5; k++) {
            box(wall, red, s * (gap + k * (1.72 - gap) / 4), .2, 1.74, .057, .42, .057);
          }
          box(wall, vermilion, s * (.88 + gap / 2), .35, 1.74, 1.8 - gap, .07, .078);
        }
      }
      roof(level, 1.68, 1.08);
    }
    floor(.33, 1, true);
    floor(2.42, .7, false);
    floor(3.89, .48, false);
    pole(g, black, 0, 5.53, 0, .043, .99);
    for (let i = 0; i < 5; i++) pole(g, gold, 0, 5.3 + i * .108, 0, .18 - i * .026, .045);
    add(g, ball, gold, 0, 5.97, 0, .065, .15, .065);
  }

  function gate(p, x, y, z, turn, s) {
    const g = group(p, x, y, z, turn, s);
    for (const sign of [-1, 1]) {
      const leg = group(g, .94 * sign, 0, 0);
      leg.rotation.z = .08 * sign;
      pole(leg, vermilion, 0, 1.17, 0, .115, 2.53);
      pole(leg, black, 0, .18, 0, .14, .44);
      pole(leg, gold, 0, .41, 0, .14, .053);
      box(g, red, sign * .76, 2.24, 0, .37, .18, .36);
      lantern(g, sign * 1.15, 1.51, 0, .72);
    }
    box(g, red, 0, 1.91, 0, 2.81, .14, .19);
    crest(g, 0, 2.13, .2, .86);
    for (let i = -6; i < 6; i++) {
      const a = i / 6, b = (i + 1) / 6;
      for (const [h, c, r] of [[2.39, vermilion, .14], [2.53, black, .115]]) {
        beam(g, c, [a * 1.66, h + a ** 4 * .28, 0], [b * 1.66, h + b ** 4 * .28, 0], r);
      }
    }
  }

  function island(g) {
    const greens = [0x267a68, 0x2e9a69, 0x65ad5d, 0x91bf62];
    const slate = [0x353459, 0x3d4565, 0x635472, 0x243256, 0x4f4b69];
    const radius = 4.54;
    add(g, new T.CylinderGeometry(radius, 3.46, 1.56, 14), 0x2b2c52, 0, -.83, 0);
    add(g, new T.CylinderGeometry(4.48, 4.52, .35, 20), 0x64a863, 0, -.09, 0);
    add(g, cone, 0x2d2952, 0, -2.75, 0, 3.99, 4.12, 3.99).rotation.x = PI;
    for (let i = 0; i < 38; i++) {
      const a = i * tau / 38, dx = cos(a), dz = sin(a);
      const edge = radius * (.93 + random() * .08);
      const h = .83 + random() * .98;
      rock(g, pick(slate), dx * (edge - .6), -h, dz * (edge - .6), .71 + random() * .39, h, .87);
      rock(g, pick(slate), dx * 2.1, -2.12, dz * 2.1, 1.36, 1.45 + random() * 1.19, 1.36);
      if (i % 4 === 1) {
        const base = add(g, cone, pick(slate), dx, -3.7, dz, 1.28, 3.2 + random() * 1.8, 1.28);
        base.rotation.x = PI;
      }
      rock(g, pick(greens), dx * edge, -.22, dz * edge, .72, .42 + random() * .3, .65);
      for (let j = 0; j < 8; j++) {
        const r = edge - .95 + random() * 1.42;
        const w = random() * .39 + .1;
        rock(g, pick(greens), dx * r, .1 + random() * .14, dz * r, w, .81 * w, w);
      }
      if (i % 3 === 0) {
        const length = 5 + random() * 11;
        for (let j = 0; j < length; j++) {
          const w = .27 * (1 - j / length) + .09;
          rock(g, j > 6 ? 0x176164 : pick(greens), dx * (edge + .49), -.31 - j * .17, dz * (edge + .49), w, .29, w);
        }
      }
    }
    for (let i = 0; i < 27; i++) {
      const a = i * 2.4, r = 3.4 + random() * 2.95, w = random() ** 2 * .42 + .045;
      rock(g, pick(slate), cos(a) * r, -1.63 - random() * 4.17, sin(a) * r, w, w * 1.39, w);
    }
  }

  // Wrap the eye opening and the angled eyes around the hood so the
  // silhouette holds up when the viewer turns the island sideways.
  function mask(head) {
    add(head, round, ink, 0, 0, 0, .65, .67, .63);
    function band(color, start, end, bottom, top, lift) {
      const strip = new T.PlaneGeometry(1, 1, 32, 4);
      const { position, uv } = strip.attributes;
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i), t = start + (end - start) * u;
        const y = bottom(u) * (1 - uv.getY(i)) + top(u) * uv.getY(i);
        const r = Math.sqrt(1 - y * y);
        position.setXYZ(i, .65 * r * sin(t), .67 * y, .63 * r * cos(t));
      }
      strip.computeVertexNormals();
      add(head, strip, color, 0, 0, 0, lift, lift, lift);
    }
    const curve = u => (2 * u - 1) ** 2;
    band(0xffedc6, -1.13, 1.13, u => -.17 - .077 * curve(u), u => .15 + .086 * curve(u), 1.018);
    for (const side of [-1, 1]) {
      const x = u => side > 0 ? u : 1 - u;
      const brow = u => .012 + .083 * x(u);
      band(0x030d1a, side * .4 - .231, side * .4 + .231,
        u => brow(u) - .167 * (1 - curve(u)), brow, 1.04);
    }
    // Rim light on the hood and two folded ends of the head tie.
    band(0x30507d, -.57, 1.09, u => .81 - .4 * u * u, u => .81 - .4 * u * u + .081 * sin(u * PI), 1.02);
    add(head, ball, ink, -.625, 0, 0, .12, .13, .13);
    add(head, ball, ink, -.78, .065, 0, .218, .093, .072).rotation.z = -.3;
    add(head, ball, ink, -.753, -.125, .012, .17, .092, .076).rotation.z = .87;
  }

  function ninja(parent) {
    const g = group(parent, 1.6, .51, 3.78, .34, 1.2);
    // Wide stance, one fist drawn back and the other raised.
    for (const s of [-1, 1]) {
      const z = -.1 * s;
      beam(g, black, [s * .127, .43, 0], [s * .32, .13, z], .14);
      add(g, ball, ink, s * .325, .095, z + .046, .18, .126, .242).rotation.y = s * .4;
      add(g, ball, tile, s * .305, .19, z, .16, .067, .158);
    }
    add(g, ball, black, 0, .59, 0, .334, .38, .27);
    beam(g, 0x324771, [-.226, .83, .14], [.084, .51, .25], .04);
    beam(g, 0x324771, [.226, .83, .14], [-.084, .51, .25], .04);
    pole(g, jade, 0, .455, 0, .322, .095);
    box(g, gold, -.025, .457, .319, .12, .09, .045);
    beam(g, black, [-.2, .737, 0], [-.454, .58, .148], .143);
    beam(g, jade, [-.454, .58, .148], [-.49, .655, .237], .132);
    add(g, ball, ink, -.485, .742, .308, .159, .184, .161);
    beam(g, black, [.2, .742, 0], [.426, .58, -.106], .139);
    beam(g, jade, [.426, .58, -.106], [.43, .48, -.04], .124);
    add(g, ball, ink, .43, .41, .062, .148, .161, .155);
    pole(g, 0x009580, 0, .85, 0, .406, .15).rotation.z = .104;
    pole(g, jade, 0, .909, 0, .449, .13).rotation.z = -.118;
    pole(g, mint, 0, .956, 0, .452, .035).rotation.z = -.118;
    const head = group(g, -.052, 1.48, .04, -.04);
    head.rotation.x = -.23;
    head.rotation.z = -.04;
    mask(head);

    // The scarf stays separate from the baked geometry to bend in the wind.
    const scarf = new T.Mesh(new T.PlaneGeometry(1, 1, 28, 2),
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
    const { uv } = scarf.geometry.attributes;
    const colors = [];
    for (let i = 0; i < uv.count; i++) {
      const color = new T.Color(uv.getY(i) === 1 ? mint : uv.getY(i) ? jade : 0x008f86);
      colors.push(color.r, color.g, color.b);
    }
    scarf.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    scarf.frustumCulled = false;
    scarf.position.copy(g.position);
    scarf.rotation.copy(g.rotation);
    scarf.scale.copy(g.scale);
    model.add(scarf);
    return scarf;
  }

  const hill = group(solids, 0, 0, 0);
  island(hill);
  dojo(hill);
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const step = box(hill, pick([0xd3ac93, 0xf8d399, 0xd1ad92]), -.05 - t * 1.4, .12, 1.37 + t * 2.97, 1.09, .08, .254);
    step.rotation.y = -.38 + .09 * random();
  }
  gate(hill, -1.08, .15, 3.44, -.32, .94);
  const scarf = ninja(hill);
  blossomTree(hill, 3.03, 1.13, 1.14, -.51);
  blossomTree(hill, -3.05, -.46, .85, .46);
  for (const [x, z, h] of [[-3.92,.69,2],[-3.56,1.47,1.5],[-2.32,-2.7,3.66],[-3.1,-2,2.93],[2.96,-2.13,3.36],[3.68,-1.37,2.86],[3.97,-.68,1.8],[2,-3.29,3.11],[-2.81,2.22,1.05],[2.67,2.72,1.35]]) {
    pine(hill, x, .08, z, h);
  }
  for (const [x, z] of [[-2.7,3.02],[.27,3.9],[2.57,2.76],[-3.83,1.84],[.22,1.76],[-1.22,1.97],[3.99,-.92]]) {
    pole(hill, black, x, .59, z, .059, 1.04);
    lantern(hill, x, 1, z, .76);
    add(hill, cone, tile, x, 1.28, z, .29, .22, .29);
  }
  for (let i = 0; i < 120; i++) {
    const a = random() * tau, r = 2.87 + random() * 1.41;
    if (sin(a) > .55 && Math.abs(cos(a)) < .5) continue;
    const x = cos(a) * r, z = sin(a) * r, w = .06 + random() * .15;
    rock(hill, pick([0xfb705d,0xffcc4d,0xff86aa,0x8cc442]), x, .28, z, w, 1.23 * w, w);
  }

  // Collapse the stationary pieces into a single draw call.
  const positions = [], normals = [], colors = [];
  const point = vec(0, 0, 0), matrix = new T.Matrix3();
  solids.updateMatrixWorld(true);
  solids.traverse(obj => {
    if (!obj.isMesh) return;
    const { position, normal } = obj.geometry.attributes;
    const { index } = obj.geometry;
    const color = obj.material.color;
    matrix.getNormalMatrix(obj.matrixWorld);
    for (let i = 0; i < (index ? index.count : position.count); i++) {
      const j = index ? index.getX(i) : i;
      point.fromBufferAttribute(position, j).applyMatrix4(obj.matrixWorld);
      positions.push(point.x, point.y, point.z);
      point.fromBufferAttribute(normal, j).applyMatrix3(matrix).normalize();
      normals.push(point.x, point.y, point.z);
      colors.push(color.r, color.g, color.b);
    }
  });
  const geometry = new T.BufferGeometry();
  for (const [key, values] of [['position', positions], ['normal', normals], ['color', colors]]) {
    geometry.setAttribute(key, new T.Float32BufferAttribute(values, 3));
  }
  model.add(new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));

  const texture = document.createElement('canvas');
  texture.width = texture.height = 64;
  const ctx = texture.getContext('2d');
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, '#ffdd84');
  glow.addColorStop(.23, '#ff803c80');
  glow.addColorStop(1, '#ff661100');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  const glowMap = new T.CanvasTexture(texture);
  const aura = new T.SpriteMaterial({map: glowMap, depthWrite: false, blending: T.AdditiveBlending});
  for (const g of flares) {
    const sprite = new T.Sprite(aura);
    g.getWorldPosition(sprite.position);
    sprite.scale.setScalar(g.getWorldScale(point).x * 1.64);
    model.add(sprite);
  }

  return { model, scarf, aura };
}
