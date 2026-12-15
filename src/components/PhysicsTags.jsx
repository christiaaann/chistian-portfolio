import React, { useEffect, useRef } from 'react';
import Matter from 'matter-js';

const INK = '#1a1a1a';

const TAGS = [
  { label: 'MAKING IT POP', icon: 'brush', bg: '#ff8a50' },
  { label: 'THINKING SYSTEMS', icon: 'network', bg: '#f8bbd0' },
  { label: 'MOVING RECTANGLES', icon: 'move', bg: '#90caf9' },
  { label: 'PROTOTYPING', icon: 'layers', bg: '#f3f4f6' },
  { label: 'REFRAMING PROBLEMS', icon: 'hash', bg: '#52b788' },
  { label: 'TESTING', icon: 'flask', bg: '#d1c4e9' },
  { icon: 'smile', bg: '#ffd54f', isCircle: true },
  { icon: 'sparkle', bg: '#ffca28', isCircle: true },
];

// Minimal line icons (24x24 grid, stroke-based)
const ICONS = {
  brush: <path d="M4 20l4-1L19 8l-4-4L4 15z" />,
  network: (
    <>
      <circle cx="12" cy="5" r="2" />
      <circle cx="5" cy="19" r="2" />
      <circle cx="19" cy="19" r="2" />
      <path d="M12 7v4M12 11l-5.5 6.5M12 11l5.5 6.5" />
    </>
  ),
  move: <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />,
  layers: <path d="M12 3L3 8l9 5 9-5zM3 13l9 5 9-5" />,
  hash: <path d="M5 9h14M5 15h14M10 4l-2 16M16 4l-2 16" />,
  flask: <path d="M9 3h6M10 3v6L5 18a1.5 1.5 0 0 0 1.3 2.2h11.4A1.5 1.5 0 0 0 19 18l-5-9V3" />,
  smile: <path d="M8.5 14c.9 1 2.1 1.5 3.5 1.5s2.6-.5 3.5-1.5M9 9.5h.01M15 9.5h.01" />,
  sparkle: <path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" />,
};

function Icon({ name, size }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {ICONS[name]}
    </svg>
  );
}

const STEP = 1000 / 60; // fixed physics step: pareho ang takbo sa 60Hz at 120Hz na screen
const WALL = 120; // kapal ng floor at walls
const BIG = 4000; // haba ng walls para walang makalusot
const PAD = 3; // puwang sa pagitan ng mga tag (px)
const TILT = 0.55; // pinakamalaking anggulo ng tag sa simula (~31°)
const SPAWN_DELAY = 400; // ms bago bumagsak ang cluster
const SHAKE_THRESHOLD = 12; // m/s², linear acceleration (walang gravity). Bawasan (hal. 8) kung mahina pa rin
const SHAKE_COOLDOWN = 350; // ms sa pagitan ng dalawang shake kick
const BODY = { restitution: 0.45, friction: 0.3, frictionAir: 0.02, density: 0.002 };
const WALL_OPTS = { isStatic: true, restitution: 0.5, friction: 0.4 };

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// Sticker look: malinis na ink border at hard offset shadow
const TAG_CLASS = [
  'pointer-events-auto absolute left-0 top-0 flex items-center justify-center gap-2',
  'rounded-full border-[1.5px] border-[#1a1a1a] font-mono font-semibold leading-none',
  'text-[11px] sm:text-[12.5px] tracking-[0.04em] whitespace-nowrap',
  'cursor-grab touch-none select-none will-change-transform',
  'shadow-[3px_3px_0_#1a1a1a] transition-shadow duration-200 ease-out',
  'data-[grabbed=true]:shadow-[7px_9px_0_#1a1a1a] data-[grabbed=true]:cursor-grabbing',
].join(' ');

export default function PhysicsTags() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let cleanup;
    let disposed = false;
    const start = () => {
      if (!disposed) cleanup = setupPhysics(container);
    };

    // Hintayin ang fonts para tama ang sukat ng bawat tag
    if (document.fonts?.ready) document.fonts.ready.then(start);
    else start();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden select-none"
    >
      {TAGS.map((tag, i) => (
        <div
          key={i}
          data-tag
          className={`${TAG_CLASS} ${tag.isCircle ? 'h-[46px] w-[46px]' : 'px-[20px] py-[11px]'}`}
          style={{ backgroundColor: tag.bg, color: INK }}
        >
          <Icon name={tag.icon} size={tag.isCircle ? 20 : 15} />
          {tag.label && <span>{tag.label}</span>}
        </div>
      ))}
    </div>
  );
}

function setupPhysics(container) {
  const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint, Query } = Matter;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const engine = Engine.create({
    gravity: { x: 0, y: 1 },
    positionIterations: 10,
    velocityIterations: 8,
  });
  const { world } = engine;

  let width = container.clientWidth;
  let height = container.clientHeight;

  // Walls: static, gumagalaw lang kapag nag-resize
  const floor = Bodies.rectangle(0, 0, BIG, WALL, WALL_OPTS);
  const ceiling = Bodies.rectangle(0, 0, BIG, WALL, WALL_OPTS);
  const leftWall = Bodies.rectangle(0, 0, WALL, BIG, WALL_OPTS);
  const rightWall = Bodies.rectangle(0, 0, WALL, BIG, WALL_OPTS);
  Composite.add(world, [floor, ceiling, leftWall, rightWall]);

  const placeWalls = () => {
    Body.setPosition(floor, { x: width / 2, y: height + WALL / 2 });
    Body.setPosition(ceiling, { x: width / 2, y: -BIG / 2 }); // malayo sa taas para hindi maabot ng cluster
    Body.setPosition(leftWall, { x: -WALL / 2, y: height / 2 });
    Body.setPosition(rightWall, { x: width + WALL / 2, y: height / 2 });
  };
  placeWalls();

  // Tags
  const els = [...container.querySelectorAll('[data-tag]')];
  const items = els.map((el, i) => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const isCircle = TAGS[i].isCircle;
    const hw = isCircle ? Math.max(w, h) / 2 : w / 2;
    const hh = isCircle ? hw : h / 2;
    const body = isCircle
      ? Bodies.circle(0, 0, hw, BODY)
      : Bodies.rectangle(0, 0, w, h, { ...BODY, chamfer: { radius: h / 2 } });
    // Probe: bahagyang mas malaki na kopya para may puwang ang bawat tag habang nagsasalansan
    const probe = isCircle
      ? Bodies.circle(0, 0, hw + PAD)
      : Bodies.rectangle(0, 0, w + PAD * 2, h + PAD * 2, { chamfer: { radius: h / 2 + PAD } });
    el.style.transform = 'translate3d(0, -9999px, 0)'; // nakatago hangga't hindi pa nahuhulog
    return { el, body, probe, hw, hh, r: Math.hypot(hw, hh), isCircle, spawned: false, x: 0, y: 0 };
  });

  // Cluster: bawat tag may sariling anggulo, magkakadikit pero hindi nagpapatong
  const spawnCluster = () => {
    const maxW = Math.min(width - 32, clamp(width * 0.5, 240, 560));
    const cx = clamp(width / 2 + (Math.random() - 0.5) * width * 0.1, maxW / 2, width - maxW / 2);
    const cy = -240; // nasa labas ng screen
    const rand = (range) => (Math.random() * 2 - 1) * range;
    const placed = [];

    // Free ang puwesto kung walang tumatama ang probe nito sa mga nauna nang nailagay
    const isFree = (it, x, y, angle) => {
      Body.setPosition(it.probe, { x, y });
      Body.setAngle(it.probe, angle);
      const hits = Query.collides(it.probe, placed.map((p) => p.body));
      return !hits.some((c) => c.collided);
    };

    // Malalaki muna para mas maayos ang pagkakasalansan ng maliliit
    const order = [...items].sort((a, b) => b.hw * b.hh - a.hw * a.hh);

    for (const it of order) {
      let spot = null;

      if (!placed.length) {
        const angle = rand(TILT);
        if (isFree(it, cx, cy, angle)) spot = { x: cx, y: cy, angle };
      } else {
        // Maghanap ng puwesto malapit sa cluster, pinakamababa muna (parang gravity)
        for (let t = 0; t < 300; t++) {
          const anchor = placed[Math.floor(Math.random() * placed.length)];
          const x = anchor.x + rand((anchor.hw + it.hw + PAD) * 1.1);
          const y = anchor.y + rand((anchor.hh + it.hh + PAD) * 1.4);
          const angle = rand(TILT);
          const inBand = x >= cx - maxW / 2 + it.hw && x <= cx + maxW / 2 - it.hw;
          if (inBand && (!spot || y > spot.y) && isFree(it, x, y, angle)) {
            spot = { x, y, angle };
          }
        }
      }

      // Fallback: ilagay sa itaas ng lahat para siguradong walang mapatong
      if (!spot) {
        const top = Math.min(...placed.map((p) => p.y - p.r));
        spot = { x: cx, y: top - it.r - PAD, angle: rand(TILT) };
      }

      Body.setPosition(it.body, { x: spot.x, y: spot.y });
      Body.setAngle(it.body, spot.angle);
      Composite.add(world, it.body);
      it.x = spot.x;
      it.y = spot.y;
      it.spawned = true;
      placed.push(it);
    }
  };

  // Sariling input (pointer events) para gumana sa mouse AT touch
  const mouse = Mouse.create(document.createElement('div'));
  const mouseConstraint = MouseConstraint.create(engine, {
    mouse,
    constraint: { stiffness: 0.2, damping: 0.1, render: { visible: false } },
  });
  Composite.add(world, mouseConstraint);

  let grabbed = null;

  const setPointer = (e) => {
    const r = container.getBoundingClientRect();
    mouse.position.x = e.clientX - r.left;
    mouse.position.y = e.clientY - r.top;
  };

  const onDown = (e) => {
    if (e.button !== 0) return;
    grabbed = items.find((it) => it.el === e.currentTarget) ?? null;
    setPointer(e);
    mouse.button = 0;
    if (grabbed) grabbed.el.dataset.grabbed = 'true';
  };

  const onMove = (e) => {
    if (mouse.button === 0) setPointer(e);
  };

  const onUp = () => {
    mouse.button = -1;
    if (grabbed) {
      delete grabbed.el.dataset.grabbed;
      grabbed = null;
    }
  };

  // Impulse: idinagdag ang bilis sa lahat ng tags
  const kick = (vx, vy) => {
    for (const it of items) {
      if (!it.spawned) continue;
      const { body } = it;
      Body.setVelocity(body, { x: body.velocity.x + vx, y: body.velocity.y + vy });
    }
  };

  // Window shake: kapag mabilis na ginalaw ang browser window
  let winX = window.screenX;
  let winY = window.screenY;
  let lastWinKick = 0;

  // Mobile shake: gamit ang linear acceleration (walang gravity) para hindi apektado ng pag-ikot ng phone.
  // Sinusukat ang lakas ng buong galaw, hindi ang pagbabago sa pagitan ng dalawang sample,
  // kaya gumagana kahit iba ang sampling rate ng bawat phone.
  let lastShake = 0;
  let lowG = null; // para lang sa fallback kapag walang linear acceleration ang device

  const onMotion = (e) => {
    let x = 0;
    let y = 0;
    let z = 0;

    const lin = e.acceleration;
    if (lin && lin.x != null) {
      x = lin.x;
      y = lin.y || 0;
      z = lin.z || 0;
    } else {
      // Fallback: tanggalin ang gravity gamit ang low-pass filter
      const g = e.accelerationIncludingGravity;
      if (!g) return;
      const gx = g.x || 0;
      const gy = g.y || 0;
      const gz = g.z || 0;
      lowG = lowG ?? { x: gx, y: gy, z: gz };
      const k = 0.85;
      lowG = {
        x: k * lowG.x + (1 - k) * gx,
        y: k * lowG.y + (1 - k) * gy,
        z: k * lowG.z + (1 - k) * gz,
      };
      x = gx - lowG.x;
      y = gy - lowG.y;
      z = gz - lowG.z;
    }

    const force = Math.hypot(x, y, z);
    const now = performance.now();
    if (force > SHAKE_THRESHOLD && now - lastShake > SHAKE_COOLDOWN) {
      lastShake = now;
      const power = clamp(force / 40, 0, 1); // mas malakas ang shake, mas mataas ang talon
      kick(clamp(x * 0.5, -12, 12), -(5 + power * 7));
    }
  };

  // iOS kailangan ng permission galing sa user gesture (tap). Sa Android, hindi na kailangan.
  const DME = window.DeviceMotionEvent;
  let motionOn = false;
  let asked = false;

  const startMotion = () => {
    if (motionOn) return;
    motionOn = true;
    window.addEventListener('devicemotion', onMotion);
  };

  const askMotion = async () => {
    if (asked) return;
    asked = true;
    window.removeEventListener('click', askMotion);
    window.removeEventListener('touchend', askMotion);
    try {
      const res = await DME.requestPermission();
      if (res === 'granted') startMotion();
      else console.warn('[shake] denied ang motion permission:', res);
    } catch (err) {
      console.warn('[shake] hindi nakuha ang motion permission:', err);
    }
  };

  if (typeof DME?.requestPermission === 'function') {
    // Dalawang event para tiyak na may user gesture sa iOS
    window.addEventListener('click', askMotion);
    window.addEventListener('touchend', askMotion, { passive: true });
  } else {
    startMotion();
  }

  const render = (alpha) => {
    for (const it of items) {
      if (!it.spawned) continue;
      const b = it.body;
      // Interpolate sa pagitan ng dalawang physics step para smooth sa anumang refresh rate
      const x = b.positionPrev.x + (b.position.x - b.positionPrev.x) * alpha;
      const y = b.positionPrev.y + (b.position.y - b.positionPrev.y) * alpha;
      const a = b.anglePrev + (b.angle - b.anglePrev) * alpha;
      it.el.style.transform = `translate3d(${x - it.hw}px, ${y - it.hh}px, 0) rotate(${a}rad)`;
    }
  };

  const t0 = performance.now();
  let launched = false;
  let last = t0;
  let acc = 0;
  let raf = 0;

  const frame = (now) => {
    acc += clamp(now - last, 0, 100); // limit para hindi mag-spiral kapag na-pause ang tab
    last = now;

    if (!launched && now - t0 >= SPAWN_DELAY) {
      spawnCluster();
      launched = true;
    }

    const wx = window.screenX;
    const wy = window.screenY;
    const dx = wx - winX;
    const dy = wy - winY;
    winX = wx;
    winY = wy;
    if (Math.hypot(dx, dy) > 12 && now - lastWinKick > 300) {
      lastWinKick = now;
      kick(clamp(dx * 0.5, -14, 14), clamp(dy * 0.5, -14, 14) - 5);
    }

    while (acc >= STEP) {
      Engine.update(engine, STEP);
      acc -= STEP;
    }
    render(acc / STEP);
    raf = requestAnimationFrame(frame);
  };

  // Reduced motion: walang intro, settled na agad ang tags
  if (reduceMotion) {
    spawnCluster();
    launched = true;
    for (let s = 0; s < 300; s++) Engine.update(engine, STEP);
  }

  // Responsive: ibalik sa loob ng screen ang tags na nalampasan
  const ro = new ResizeObserver(() => {
    width = container.clientWidth;
    height = container.clientHeight;
    placeWalls();
    for (const it of items) {
      if (!it.spawned) continue;
      const { x, y } = it.body.position;
      const nx = clamp(x, it.hw, width - it.hw);
      const ny = Math.min(y, height - it.hh);
      if (nx !== x || ny !== y) Body.setPosition(it.body, { x: nx, y: ny });
    }
  });
  ro.observe(container);

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('blur', onUp);
  items.forEach((it) => it.el.addEventListener('pointerdown', onDown));

  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    items.forEach((it) => it.el.removeEventListener('pointerdown', onDown));
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('blur', onUp);
    window.removeEventListener('devicemotion', onMotion);
    window.removeEventListener('click', askMotion);
    window.removeEventListener('touchend', askMotion);
    Engine.clear(engine);
  };
}