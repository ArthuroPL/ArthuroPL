import { useEffect, useRef } from 'react';
import type { Status } from '../lib/types';

const base = `${import.meta.env.BASE_URL}assets/poses/`;
const W = 780, H = 888; // rozmiar kadrów po obróbce

interface Pose { id: number; yaw: number; mirror?: boolean; mouth?: [number, number] }
/**
 * Zestaw ujęć postaci. `yaw` = kierunek, w którym patrzy postać (stopnie; 0 = na wprost, + = w prawo widza,
 * ±180 = plecami). Ujęcia lustrzane uzupełniają drugą stronę obrotu. `mouth` = punkt ust w pikselach kadru.
 */
const POSES: Pose[] = [
  { id: 6, yaw: -180 },
  { id: 7, yaw: -145 },
  { id: 3, yaw: -125 },
  { id: 4, yaw: -90 },
  { id: 5, yaw: -65, mirror: true, mouth: [W - 429, 200] },
  { id: 8, yaw: -45, mirror: true, mouth: [W - 453, 194] },
  { id: 2, yaw: -35, mouth: [338, 196] },
  { id: 10, yaw: 10, mouth: [405, 189] },
  { id: 1, yaw: 30, mouth: [441, 196] },
  { id: 8, yaw: 45, mouth: [453, 194] },
  { id: 5, yaw: 65, mouth: [429, 200] },
  { id: 4, yaw: 90, mirror: true },
  { id: 3, yaw: 125, mirror: true },
  { id: 7, yaw: 145, mirror: true },
  { id: 6, yaw: 180 },
];
const url = (id: number) => `url(${base}p${id}.webp)`;
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

interface Props { status: Status; a: string; b: string; intensity: number; sway: boolean }

/**
 * Hologram z kadrów postaci: obrót za kursorem to płynne przenikanie sąsiednich ujęć,
 * „Myśli” = pełny obrót wokół własnej osi. Dodatkowo oddychanie, ruch ust (ujęcia z twarzą),
 * skan, linie i glitch.
 */
export function FigureHead({ status, a, b, intensity, sway }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const poseEls = useRef<(HTMLDivElement | null)[]>([]);
  const jawEls = useRef<(HTMLDivElement | null)[]>([]);
  const glitch = useRef<(HTMLDivElement | null)[]>([]);
  const live = useRef({ status, intensity, sway });
  live.current = { status, intensity, sway };

  useEffect(() => {
    POSES.forEach(p => { const i = new Image(); i.src = `${base}p${p.id}.webp`; }); // preload
    const m = { x: 0 };
    const onMove = (e: PointerEvent) => { m.x = (e.clientX / innerWidth - 0.5) * 2; };
    addEventListener('pointermove', onMove);
    const cur = { yaw: 0, jaw: 0, think: 0, glitch: 0, pulse: 0, scan: 0 };
    let raf = 0, last = performance.now(), t = 0, lastIdle = '';
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
      const { status: s, intensity: I, sway: sw } = live.current;
      const k = 1 - Math.exp(-dt * 4), kf = 1 - Math.exp(-dt * 18);
      cur.jaw += ((s === 'speaking' ? Math.min(1, 0.1 + 0.95 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.7 + 1))) : 0) - cur.jaw) * kf;
      cur.think += ((s === 'thinking' ? 1 : 0) - cur.think) * k;
      cur.glitch += ((s === 'error' ? 1 : 0) - cur.glitch) * k;
      cur.pulse += ((s === 'listening' ? 1 : 0) - cur.pulse) * k;
      cur.scan = (cur.scan + dt * (s === 'thinking' ? 0.7 : s === 'error' ? 1.2 : s === 'listening' ? 0.35 : 0.2)) % 1.4;

      // kąt obrotu
      const target = m.x * 55 + (sw ? Math.sin(t * 0.22) * 14 : 0);
      if (s === 'thinking') cur.yaw = wrap(cur.yaw + 70 * dt);
      else cur.yaw = wrap(cur.yaw + wrap(target - cur.yaw) * Math.min(1, dt * 3.2));

      // przenikanie dwóch sąsiednich ujęć
      const y = cur.yaw;
      let i = 0;
      while (i < POSES.length - 2 && POSES[i + 1].yaw <= y) i++;
      const lo = POSES[i], hi = POSES[i + 1];
      const raw = Math.min(1, Math.max(0, (y - lo.yaw) / (hi.yaw - lo.yaw)));
      const q = Math.min(1, Math.max(0, (raw - 0.3) / 0.4)), f = q * q * (3 - 2 * q); // krótkie przenikanie = mniej „podwójnej głowy”
      const dom = raw < 0.5 ? i : i + 1;
      poseEls.current.forEach((el, n) => {
        if (!el) return;
        if (n === i) { el.style.display = 'block'; el.style.opacity = '1'; }
        else if (n === i + 1) { el.style.display = 'block'; el.style.opacity = String(f); }
        else el.style.display = 'none';
      });
      jawEls.current.forEach((el, n) => {
        if (el) el.style.transform = n === dom ? `translateY(${cur.jaw * 0.012 * H}px) scaleY(${1 + cur.jaw * 0.035})` : '';
      });

      const breathe = Math.sin(t * 1.3);
      if (stack.current) stack.current.style.transform = `translateY(${breathe * -2}px) scale(${1 + breathe * 0.004})`;
      const r = root.current;
      if (r) {
        const flick = s === 'error' ? 0.5 + Math.random() * 0.5 : 1;
        r.style.setProperty('--glow', String((0.35 + cur.pulse * 0.4 * (0.5 + 0.5 * Math.sin(t * 7)) + cur.think * 0.15) * I * flick));
        r.style.setProperty('--scan', `${(cur.scan - 0.2) * 100}%`);
        r.style.setProperty('--think', String(cur.think));
        r.style.setProperty('--err', String(cur.glitch));
        r.style.filter = cur.glitch > 0.05 ? `hue-rotate(${Math.sin(t * 30) * 12 * cur.glitch}deg) saturate(${1 + cur.glitch * 0.4})` : '';
        r.style.transform = cur.glitch > 0.3 && Math.random() < 0.15 ? `translateX(${(Math.random() - 0.5) * 14 * cur.glitch}px)` : '';
      }
      const img = url(POSES[dom].id);
      if (img !== lastIdle) { lastIdle = img; glitch.current.forEach(g => g && (g.style.backgroundImage = img)); }
      glitch.current.forEach((g, n) => {
        if (!g) return;
        const on = cur.glitch > 0.3 && Math.random() < 0.3;
        g.style.opacity = on ? '1' : '0';
        g.style.transform = `${POSES[dom].mirror ? 'scaleX(-1) ' : ''}translateX(${on ? (Math.random() - 0.5) * 36 * (n + 1) : 0}px)`;
        if (on) { const yy = Math.random() * 90, h = 2 + Math.random() * 8; g.style.clipPath = `inset(${yy}% 0 ${100 - yy - h}% 0)`; }
      });
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', onMove); };
  }, []);

  const mask = (p: Pose, [mx, my]: [number, number]) => {
    const g = `radial-gradient(ellipse 9% 5.5% at ${(mx / W) * 100}% ${((my + 18) / H) * 100}%,#000 55%,transparent 100%)`;
    return { WebkitMaskImage: g, maskImage: g, transformOrigin: `${(mx / W) * 100}% ${(my / H) * 100}%`, backgroundImage: url(p.id) };
  };
  return (
    <div className="fig-wrap" data-s={status} ref={root} style={{ ['--a' as string]: a, ['--b' as string]: b, ['--i' as string]: intensity }}>
      <div className="fig-beam" />
      <div className="fig" style={{ aspectRatio: `${W}/${H}` }}>
        <div className="fig-rings"><i /><i /><i /><u className="ring-pulse" /><u className="ring-pulse r2" /></div>
        <div className="fig-stack" ref={stack}>
          {POSES.map((p, n) => (
            <div key={n} className="layer pose" ref={el => { poseEls.current[n] = el; }} style={{ backgroundImage: url(p.id), ['--img' as string]: url(p.id), transform: p.mirror ? 'scaleX(-1)' : undefined, display: 'none' }}>
              {p.mouth && <div className="layer jaw" ref={el => { jawEls.current[n] = el; }} style={mask(p, p.mouth)} />}
              <div className="layer fx tint" /><div className="layer fx scanband" /><div className="layer fx lines" />
            </div>
          ))}
          {[0, 1, 2].map(n => <div key={n} className="layer glitch" ref={el => { glitch.current[n] = el; }} />)}
        </div>
      </div>
    </div>
  );
}
