import { useEffect, useRef } from 'react';
import type { Status } from '../lib/types';

const IMG = `${import.meta.env.BASE_URL}assets/figure.png`;

// Punkty w układzie obrazu figure.png (910×924) jako ułamki: usta, pivot szyi.
const MOUTH = { x: 0.467, y: 0.195 };
const NECK = { x: 0.44, y: 0.27 };

interface Props { status: Status; a: string; b: string; intensity: number; sway: boolean }

/**
 * Animowane zdjęcie 2.5D: warstwa ciała (oddychanie), warstwa głowy (śledzenie kursora)
 * i warstwa szczęki (odkształcenie przy mówieniu) + hologramowe nakładki.
 */
export function FigureHead({ status, a, b, intensity, sway }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const jaw = useRef<HTMLDivElement>(null);
  const glitch = useRef<(HTMLDivElement | null)[]>([]);
  const live = useRef({ status, intensity, sway });
  live.current = { status, intensity, sway };

  useEffect(() => {
    const m = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => { m.x = (e.clientX / innerWidth - 0.5) * 2; m.y = (e.clientY / innerHeight - 0.5) * 2; };
    addEventListener('pointermove', onMove);
    const cur = { yaw: 0, pitch: 0, jaw: 0, think: 0, glitch: 0, pulse: 0, scan: 0 };
    let raf = 0, last = performance.now(), t = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
      const { status: s, intensity: I, sway: sw } = live.current;
      const k = 1 - Math.exp(-dt * 4), kf = 1 - Math.exp(-dt * 18);
      const jawT = s === 'speaking' ? Math.min(1, 0.1 + 0.95 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.7 + 1))) : 0;
      cur.jaw += (jawT - cur.jaw) * kf;
      cur.think += ((s === 'thinking' ? 1 : 0) - cur.think) * k;
      cur.glitch += ((s === 'error' ? 1 : 0) - cur.glitch) * k;
      cur.pulse += ((s === 'listening' ? 1 : 0) - cur.pulse) * k;
      const speed = s === 'thinking' ? 0.7 : s === 'error' ? 1.2 : s === 'listening' ? 0.35 : 0.2;
      cur.scan = (cur.scan + dt * speed) % 1.4;
      const swayY = sw ? Math.sin(t * 0.22) * 0.5 : 0;
      cur.yaw += (m.x * 0.8 + swayY - cur.yaw) * k * 0.8;
      cur.pitch += (m.y - cur.pitch) * k * 0.8;

      const breathe = Math.sin(t * 1.3);
      if (body.current) body.current.style.transform = `translateY(${breathe * -2}px) scale(${1 + breathe * 0.004})`;
      if (head.current) {
        const nod = s === 'speaking' ? Math.sin(t * 4.7) * 0.6 : 0;
        const tilt = cur.think * Math.sin(t * 1.4) * 1.6;
        head.current.style.transform =
          `translate(${cur.yaw * 7 + breathe * 0}px, ${cur.pitch * 5 - breathe * 2 + nod}px) rotate(${cur.yaw * 2.6 + tilt}deg)`;
      }
      if (jaw.current) jaw.current.style.transform = `translateY(${cur.jaw * 0.011 * 924}px) scaleY(${1 + cur.jaw * 0.035})`;

      const r = root.current;
      if (r) {
        const flick = s === 'error' ? 0.5 + Math.random() * 0.5 : 1;
        const glow = (0.35 + cur.pulse * 0.4 * (0.5 + 0.5 * Math.sin(t * 7)) + cur.think * 0.15) * I * flick;
        r.style.setProperty('--glow', String(glow));
        r.style.setProperty('--scan', `${(cur.scan - 0.2) * 100}%`);
        r.style.setProperty('--think', String(cur.think));
        r.style.setProperty('--pulse', String(cur.pulse));
        r.style.setProperty('--err', String(cur.glitch));
        r.style.filter = cur.glitch > 0.05 ? `hue-rotate(${Math.sin(t * 30) * 12 * cur.glitch}deg) saturate(${1 + cur.glitch * 0.4})` : '';
        r.style.transform = cur.glitch > 0.3 && Math.random() < 0.15 ? `translateX(${(Math.random() - 0.5) * 14 * cur.glitch}px)` : '';
      }
      glitch.current.forEach((g, i) => {
        if (!g) return;
        const on = cur.glitch > 0.3 && Math.random() < 0.3;
        g.style.opacity = on ? '1' : '0';
        if (on) {
          const y = Math.random() * 90, h = 2 + Math.random() * 8;
          g.style.clipPath = `inset(${y}% 0 ${100 - y - h}% 0)`;
          g.style.transform = `translateX(${(Math.random() - 0.5) * 60 * (i + 1) * 0.6}px)`;
        }
      });
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', onMove); };
  }, []);

  const bg = { backgroundImage: `url(${IMG})` };
  return (
    <div className="fig-wrap" data-s={status} ref={root} style={{ ['--a' as string]: a, ['--b' as string]: b, ['--i' as string]: intensity }}>
      <div className="fig-beam" />
      <div className="fig">
        <div className="fig-rings"><i /><i /><i /><u className="ring-pulse" /><u className="ring-pulse r2" /></div>
        <div className="fig-stack">
          <div className="layer" ref={body} style={bg} />
          <div className="layer head" ref={head} style={{ ...bg, transformOrigin: `${NECK.x * 100}% ${NECK.y * 100}%` }}>
            <div className="layer jaw" ref={jaw} style={{ ...bg, transformOrigin: `${MOUTH.x * 100}% ${MOUTH.y * 100}%` }} />
          </div>
          <div className="layer fx tint" />
          <div className="layer fx scanband" />
          <div className="layer fx lines" />
          {[0, 1, 2].map(i => <div key={i} className="layer glitch" style={bg} ref={el => { glitch.current[i] = el; }} />)}
        </div>
      </div>
    </div>
  );
}
