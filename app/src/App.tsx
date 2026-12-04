import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { FigureHead } from './components/FigureHead';
import { HistoryCard, HomeRight, LightsCard, SystemCard, TasksCard, WeatherCard } from './components/Panels';
import { Settings } from './components/Settings';
import type { Look } from './components/Settings';
import { speechSupported, useAssistant } from './hooks/useAssistant';
import { useClock } from './hooks/useClock';
import { useSystem } from './hooks/useSystem';
import { useWeather } from './hooks/useWeather';
import { INITIAL_LIGHTS, INITIAL_TASKS, SCENES } from './lib/home';
import type { Light, Task } from './lib/home';
import { ERROR_THEME, THEMES, mix } from './lib/theme';
import { STATES } from './lib/types';

type Mode = 'rdzen' | 'panele' | 'dom';
const MODES: [Mode, string][] = [['rdzen', 'Rdzeń'], ['panele', 'Panele'], ['dom', 'Dom']];
const KEY = 'jarvis.look';
const DEFAULT_LOOK: Look = { themeId: 'cyan', customA: THEMES[0].a, customB: THEMES[0].b, intensity: 0.4, sway: true };
const loadLook = (): Look => { try { return { ...DEFAULT_LOOK, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return DEFAULT_LOOK; } };
const pad = (x: number) => String(x).padStart(2, '0');

export function App() {
  const [mode, setMode] = useState<Mode>('panele');
  const [settings, setSettings] = useState(false);
  const [look, setLook] = useState<Look>(loadLook);
  const [lights, setLights] = useState<Light[]>(INITIAL_LIGHTS);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [temp, setTemp] = useState(21.5);
  const [locked, setLocked] = useState(true);
  const [scene, setScene] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const as = useAssistant();
  const now = useClock();
  const sys = useSystem();
  const wx = useWeather();

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(look)); } catch { /* noop */ } }, [look]);

  const status = as.status;
  const th = status === 'error' ? ERROR_THEME : look.themeId === 'custom' ? { a: look.customA, b: look.customB } : THEMES.find(t => t.id === look.themeId) ?? THEMES[0];
  const ac = th.a;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName?.match(/INPUT|TEXTAREA/)) return;
      if (e.code === 'Space') { e.preventDefault(); as.talk(); }
      else if (e.key === 'Escape') setSettings(false);
      else if (/^[1-5]$/.test(e.key)) as.force(STATES[+e.key - 1][0]);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const applyScene = (id: string) => {
    const s = SCENES.find(x => x.id === id)!;
    setScene(id);
    if (id === 'wyjscie') setLocked(true);
    setLights(ls => ls.map((l, j) => ({ ...l, on: s.vals[j] > 0, v: s.vals[j] > 0 ? s.vals[j] : l.v })));
  };

  const panel = (m: Mode, side: 'l' | 'r'): CSSProperties => {
    const on = mode === m;
    return { opacity: on ? 1 : 0, pointerEvents: on ? 'auto' : 'none', transform: `translateX(${on ? 0 : side === 'l' ? -30 : 30}px)` };
  };
  const stLabel = status === 'error' ? 'BŁĄD' : STATES.find(s => s[0] === status)![2];
  const active = status !== 'idle';
  const capMain = as.reply || (status === 'idle' && !as.user ? (as.notice || 'Naciśnij spację lub mikrofon, żeby porozmawiać') : status === 'thinking' ? '…' : '');
  const bars = [0.25, 0.4, 0.55, 0.4, 0.25].map((a, i) => status === 'speaking' || status === 'listening'
    ? Math.max(0.2, a * (0.4 + 0.6 * Math.abs(Math.sin(now.getTime() / 140 + i * 1.7)))) : a);

  const vars = { ['--a' as string]: ac, ['--dim' as string]: mix(ac, 55), ['--faint' as string]: mix(ac, 20) } as CSSProperties;
  const corner = (c: CSSProperties) => <div className="corner" style={{ ...c, borderColor: mix(ac, 55) }} />;

  return (
    <div className="screen" style={vars}>
      <div className="abs" style={{ inset: 0, background: `radial-gradient(ellipse 45% 55% at 50% 48%, color-mix(in oklch, ${th.b} 16%, transparent), transparent 72%)`, transition: 'background .8s' }} />
      <div className="abs" style={{ inset: 0, background: 'radial-gradient(ellipse 80% 80% at 50% 50%,transparent 55%,rgba(0,0,0,.7))' }} />
      <FigureHead status={status} a={th.a} b={th.b} intensity={look.intensity * 2.2} sway={look.sway} />

      {corner({ left: 20, top: 20, borderLeftWidth: 1, borderTopWidth: 1 })}{corner({ right: 20, top: 20, borderRightWidth: 1, borderTopWidth: 1 })}
      {corner({ left: 20, bottom: 20, borderLeftWidth: 1, borderBottomWidth: 1 })}{corner({ right: 20, bottom: 20, borderRightWidth: 1, borderBottomWidth: 1 })}

      <div className="abs" style={{ left: 48, right: 48, top: 36, display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 9, height: 9, borderRadius: '50%', background: ac, boxShadow: `0 0 14px ${ac}` }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ fontSize: 17, fontWeight: 500, letterSpacing: '.42em' }}>JARVIS</div>
            <div className="mono" style={{ fontSize: 10.5, letterSpacing: '.16em', color: '#6c7a85' }}>RDZEŃ 4.2 · {sys.online ? 'POŁĄCZONY' : 'BRAK SERWERA'}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 2, padding: 4, borderRadius: 999, background: 'rgba(10,16,22,.6)', border: '1px solid var(--faint)', backdropFilter: 'blur(10px)' }}>
          {MODES.map(([id, label]) => <div key={id} className="pill" onClick={() => setMode(id)} style={{ background: mode === id ? ac : 'transparent', color: mode === id ? '#03070b' : '#8a98a2' }}>{label}</div>)}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 22 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
            <div className="mono" style={{ fontSize: 22, letterSpacing: '.04em' }}>{pad(now.getHours())}:{pad(now.getMinutes())}<span style={{ color: '#55626c', fontSize: 14 }}>:{pad(now.getSeconds())}</span></div>
            <div style={{ fontSize: 12, color: '#7a8892' }}>{now.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          </div>
          <div onClick={() => setSettings(s => !s)} style={{ width: 40, height: 40, borderRadius: '50%', border: '1px solid var(--faint)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: 'rgba(10,16,22,.6)' }}>
            <div style={{ width: 14, height: 14, borderRadius: '50%', border: `2px solid ${ac}` }} />
          </div>
        </div>
      </div>

      <div className="col l" style={panel('panele', 'l')}><SystemCard info={sys.info} spark={sys.spark} online={sys.online} ac={ac} /><WeatherCard w={wx.w} error={wx.error} ac={ac} /></div>
      <div className="col r" style={panel('panele', 'r')}><TasksCard tasks={tasks} toggle={i => setTasks(ts => ts.map((t, j) => (j === i ? { ...t, done: !t.done } : t)))} ac={ac} /><HistoryCard history={as.history} /></div>
      <div className="col l" style={panel('dom', 'l')}><LightsCard lights={lights} setLights={f => { setScene(null); setLights(f); }} ac={ac} /></div>
      <div className="col r" style={panel('dom', 'r')}><HomeRight temp={temp} setTemp={setTemp} locked={locked} setLocked={setLocked} scene={scene} applyScene={applyScene} ac={ac} /></div>

      <div className="abs" style={{ left: '50%', bottom: 150, transform: 'translateX(-50%)', width: 'min(680px,calc(100% - 820px))', minWidth: 440, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center', pointerEvents: 'none' }}>
        <div style={{ fontSize: 15, color: '#8796a0', minHeight: 20 }}>{as.user ? `„${as.user}”` : ''}</div>
        <div style={{ fontSize: 24, fontWeight: 300, lineHeight: 1.35, minHeight: 32, textWrap: 'pretty', color: as.reply ? '#eef4f7' : '#5d6a73', textShadow: '0 0 24px rgba(0,0,0,.9)' }}>{capMain}</div>
      </div>

      <div className="abs" style={{ left: '50%', bottom: 44, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div role="button" aria-label="Mikrofon" onClick={as.talk} style={{ width: 68, height: 68, borderRadius: '50%', border: `1px solid ${ac}`, background: active ? mix(ac, 18) : 'rgba(8,13,18,.6)', boxShadow: `0 0 ${active ? 36 : 0}px ${mix(ac, 55)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all .35s' }}>
          <div style={{ display: 'flex', gap: 3, alignItems: 'center', height: 22 }}>{bars.map((a, i) => <div key={i} style={{ width: 3, height: Math.round(22 * a), borderRadius: 2, background: ac, transition: 'height .15s' }} />)}</div>
        </div>
        <div className="mono" style={{ fontSize: 11, letterSpacing: '.24em', color: ac }}>{stLabel}</div>
      </div>

      {!speechSupported && (
        <form className="abs" onSubmit={e => { e.preventDefault(); if (typed.trim() && status === 'idle') { void as.ask(typed.trim()); setTyped(''); } }} style={{ left: '50%', bottom: 4, transform: 'translateX(-50%)', width: 420 }}>
          <input value={typed} onChange={e => setTyped(e.target.value)} placeholder="Wpisz polecenie i naciśnij Enter" style={{ width: '100%', height: 30, padding: '0 14px', borderRadius: 999, border: '1px solid var(--faint)', background: 'rgba(8,13,18,.6)', color: '#e6edf2', font: 'inherit', fontSize: 13, outline: 'none' }} />
        </form>
      )}

      <div className="abs" style={{ left: 48, bottom: 44, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span className="mono" style={{ fontSize: 10, letterSpacing: '.18em', color: '#4e5a63' }}>STAN · KLAWISZE 1–5</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {STATES.map(([id, label]) => <button key={id} className="chip" onClick={() => as.force(id)} style={{ border: `1px solid ${status === id ? ac : 'rgba(255,255,255,.1)'}`, background: status === id ? mix(ac, 16) : 'transparent', color: status === id ? ac : '#8a98a2' }}>{label}</button>)}
        </div>
      </div>
      <div className="abs mono" style={{ right: 48, bottom: 48, fontSize: 10.5, letterSpacing: '.14em', color: '#4e5a63', textAlign: 'right', lineHeight: 1.8 }}>SPACJA · ROZMOWA<br />RUCH MYSZY · WZROK</div>

      <Settings open={settings} close={() => setSettings(false)} look={look} set={p => setLook(l => ({ ...l, ...p }))} />
    </div>
  );
}
