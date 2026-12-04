import type { CSSProperties, ReactNode } from 'react';
import type { SysInfo } from '../hooks/useSystem';
import type { Weather } from '../hooks/useWeather';
import { CITY } from '../config';
import { mix } from '../lib/theme';
import type { Light, Task } from '../lib/home';
import { SCENES } from '../lib/home';
import type { Turn } from '../lib/types';

const Card = ({ children, gap = 14, style }: { children: ReactNode; gap?: number; style?: CSSProperties }) => <div className="card" style={{ gap, ...style }}>{children}</div>;
const Cap = ({ children, color }: { children: ReactNode; color?: string }) => <span className="cap" style={color ? { color } : undefined}>{children}</span>;
const comma = (n: number | string) => String(n).replace('.', ',');

export function SystemCard({ info, spark, online, ac }: { info: SysInfo | null; spark: number[]; online: boolean; ac: string }) {
  const meters = info ? [
    { label: 'Pamięć', val: `${comma(info.ramUsedGb)} / ${info.ramTotalGb} GB`, w: (info.ramUsedGb / info.ramTotalGb) * 100 },
    ...(info.gpu !== null ? [{ label: 'GPU', val: `${info.gpu}%`, w: info.gpu }] : []),
    { label: 'Sieć', val: `${info.netMbps} Mb/s`, w: Math.min(100, (info.netMbps / 500) * 100) },
  ] : [];
  return (
    <Card gap={18}>
      <div className="row"><Cap>SYSTEM</Cap><span className="mono" style={{ fontSize: 10.5, color: online ? ac : '#ff6b78' }}>{online ? '● ONLINE' : '● OFFLINE'}</span></div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: 40, fontWeight: 300, lineHeight: 1 }}>{info ? info.cpu : '—'}<span style={{ fontSize: 18, color: '#7a8892' }}>%</span></span>
          <span style={{ fontSize: 12, color: '#7a8892' }}>obciążenie CPU</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 42 }}>
          {spark.map((v, i) => <div key={i} style={{ width: 5, height: Math.max(3, v * 0.42), background: i === spark.length - 1 ? ac : mix(ac, 35), borderRadius: 1, transition: 'height .6s' }} />)}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {meters.map(m => (
          <div key={m.label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="row" style={{ fontSize: 13 }}><span style={{ color: '#aab6be' }}>{m.label}</span><span className="mono">{m.val}</span></div>
            <div style={{ height: 3, background: 'rgba(255,255,255,.07)', borderRadius: 2 }}><div style={{ height: 3, width: `${m.w}%`, background: ac, borderRadius: 2, transition: 'width .8s' }} /></div>
          </div>
        ))}
        {!info && <span style={{ fontSize: 12.5, color: '#7a8892' }}>Brak połączenia z serwerem JARVIS (npm run dev:api).</span>}
      </div>
    </Card>
  );
}

export function WeatherCard({ w, error, ac }: { w: Weather | null; error: boolean; ac: string }) {
  return (
    <Card gap={16}>
      <div className="row"><Cap>{CITY.toUpperCase()}</Cap><span style={{ fontSize: 12, color: '#7a8892' }}>{w ? `odczuwalna ${w.feels}°`.replace('-', '−') : ''}</span></div>
      {w ? (<>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
          <span style={{ fontSize: 52, fontWeight: 300, lineHeight: 1 }}>{String(w.temp).replace('-', '−')}°</span>
          <span style={{ fontSize: 15, color: '#c3ced5' }}>{w.text}, wiatr {w.wind} km/h</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, borderTop: '1px solid rgba(255,255,255,.06)', paddingTop: 14 }}>
          {w.hours.map((h, i) => (
            <div key={h.t} style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
              <span className="mono" style={{ fontSize: 11, color: '#6c7a85' }}>{h.t}</span>
              <span style={{ fontSize: 15, color: i === 3 ? ac : undefined }}>{String(h.v).replace('-', '−')}°</span>
            </div>
          ))}
        </div>
      </>) : <span style={{ fontSize: 13.5, color: '#7a8892' }}>{error ? 'Nie udało się pobrać pogody.' : 'Pobieram pogodę…'}</span>}
    </Card>
  );
}

export function TasksCard({ tasks, toggle, ac }: { tasks: Task[]; toggle: (i: number) => void; ac: string }) {
  const d = new Date(Date.now() + 864e5).toLocaleDateString('pl-PL', { weekday: 'long' }).toUpperCase();
  return (
    <Card>
      <div className="row"><Cap>JUTRO · {d}</Cap><Cap>{tasks.filter(t => !t.done).length} DO ZROBIENIA</Cap></div>
      {tasks.map((t, i) => (
        <div key={i} onClick={() => toggle(i)} style={{ display: 'flex', gap: 14, alignItems: 'center', cursor: 'pointer', opacity: t.done ? 0.4 : 1, transition: 'opacity .3s' }}>
          <div style={{ width: 16, height: 16, borderRadius: 4, border: `1px solid ${t.done ? ac : 'rgba(255,255,255,.25)'}`, background: t.done ? ac : 'transparent', flex: 'none', transition: 'all .2s' }} />
          <span className="mono" style={{ fontSize: 12.5, color: ac, width: 42, flex: 'none' }}>{t.time}</span>
          <span style={{ fontSize: 14.5, textDecoration: t.done ? 'line-through' : 'none' }}>{t.name}</span>
        </div>
      ))}
    </Card>
  );
}

export function HistoryCard({ history }: { history: Turn[] }) {
  return (
    <Card style={{ maxHeight: 300, overflow: 'hidden' }}>
      <Cap>ROZMOWA</Cap>
      {history.length === 0 && <span style={{ fontSize: 13.5, color: '#7a8892', textWrap: 'pretty' }}>Tu pojawi się historia rozmowy. Naciśnij spację, żeby zacząć.</span>}
      {history.slice().reverse().map((h, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 5, borderTop: '1px solid rgba(255,255,255,.06)', paddingTop: 12 }}>
          <span style={{ fontSize: 13, color: '#7a8892' }}>{h.q}</span>
          <span style={{ fontSize: 13.5, lineHeight: 1.45, textWrap: 'pretty' }}>{h.a}</span>
        </div>
      ))}
    </Card>
  );
}

export function LightsCard({ lights, setLights, ac }: { lights: Light[]; setLights: (f: (l: Light[]) => Light[]) => void; ac: string }) {
  const upd = (i: number, p: Partial<Light>) => setLights(ls => ls.map((l, j) => (j === i ? { ...l, ...p } : l)));
  return (
    <Card gap={20}>
      <Cap>OŚWIETLENIE</Cap>
      {lights.map((l, i) => (
        <div key={l.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="row">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 15 }}>{l.name}</span>
              <span className="mono" style={{ fontSize: 11.5, color: l.on ? ac : '#6c7a85' }}>{l.on ? `włączone · ${l.v}%` : 'wyłączone'}</span>
            </div>
            <button className="toggle" aria-label={`Przełącz: ${l.name}`} onClick={() => upd(i, { on: !l.on })} style={{ background: l.on ? ac : 'rgba(255,255,255,.12)' }}>
              <i style={{ left: l.on ? 21 : 3, background: l.on ? '#03070b' : '#9aa7b0' }} />
            </button>
          </div>
          <input type="range" min={0} max={100} value={l.v} onChange={e => { const v = +e.target.value; upd(i, { v, on: v > 0 }); }} style={{ accentColor: ac, opacity: l.on ? 1 : 0.35 }} />
        </div>
      ))}
    </Card>
  );
}

interface HomeRightProps { temp: number; setTemp: (f: (t: number) => number) => void; locked: boolean; setLocked: (f: (l: boolean) => boolean) => void; scene: string | null; applyScene: (id: string) => void; ac: string }
export function HomeRight({ temp, setTemp, locked, setLocked, scene, applyScene, ac }: HomeRightProps) {
  return (<>
    <Card>
      <Cap>KLIMAT · SALON</Cap>
      <div className="row">
        <button className="btn-round" aria-label="Chłodniej" onClick={() => setTemp(t => Math.max(15, t - 0.5))}>−</button>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <span style={{ fontSize: 52, fontWeight: 300, lineHeight: 1 }}>{comma(temp.toFixed(1))}°</span>
          <span style={{ fontSize: 12, color: '#7a8892' }}>teraz 20,8° · grzanie</span>
        </div>
        <button className="btn-round" aria-label="Cieplej" onClick={() => setTemp(t => Math.min(28, t + 0.5))}>+</button>
      </div>
    </Card>
    <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><Cap>DRZWI WEJŚCIOWE</Cap><span style={{ fontSize: 17 }}>{locked ? 'Zamknięte' : 'Otwarte'}</span></div>
      <div onClick={() => setLocked(l => !l)} style={{ padding: '10px 16px', borderRadius: 999, border: `1px solid ${locked ? 'rgba(255,255,255,.15)' : ac}`, color: locked ? '#c3ced5' : ac, fontSize: 13, cursor: 'pointer', userSelect: 'none' }}>{locked ? 'Otwórz' : 'Zamknij'}</div>
    </Card>
    <Card>
      <Cap>SCENY</Cap>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
        {SCENES.map(s => (
          <button key={s.id} className="tile" onClick={() => applyScene(s.id)} style={{ border: `1px solid ${scene === s.id ? ac : 'rgba(255,255,255,.1)'}`, background: scene === s.id ? mix(ac, 14) : 'transparent', color: scene === s.id ? ac : '#c3ced5' }}>{s.name}</button>
        ))}
      </div>
    </Card>
  </>);
}
