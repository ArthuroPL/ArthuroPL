import { THEMES } from '../lib/theme';

export interface Look { themeId: string; customA: string; customB: string; intensity: number; sway: boolean }
interface Props { open: boolean; close: () => void; look: Look; set: (p: Partial<Look>) => void }

export function Settings({ open, close, look, set }: Props) {
  return (<>
    <div onClick={close} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.35)', opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none', transition: 'opacity .35s' }} />
    <div style={{ position: 'absolute', top: 20, right: 20, bottom: 20, width: 360, background: 'rgba(10,14,19,.92)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 20, padding: 28, display: 'flex', flexDirection: 'column', gap: 26, transform: `translateX(${open ? 0 : 420}px)`, transition: 'transform .5s cubic-bezier(.2,.8,.2,1)', overflowY: 'auto' }}>
      <div className="row"><span style={{ fontSize: 20, fontWeight: 500 }}>Wygląd</span><div onClick={close} className="mono" style={{ fontSize: 11, color: '#7a8892', cursor: 'pointer', padding: '6px 10px', border: '1px solid rgba(255,255,255,.1)', borderRadius: 6 }}>ESC</div></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="cap">MOTYW</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10 }}>
          {THEMES.map(t => (
            <div key={t.id} className="sw" onClick={() => set({ themeId: t.id, customA: t.a, customB: t.b })} style={{ borderColor: look.themeId === t.id ? t.a : 'rgba(255,255,255,.08)' }}>
              <div style={{ height: 36, borderRadius: 7, background: `linear-gradient(135deg, ${t.a}, ${t.b})` }} />
              <span style={{ fontSize: 13.5, color: look.themeId === t.id ? '#fff' : '#9aa7b0' }}>{t.name}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="cap">WŁASNE KOLORY</span>
        {([['Akcent', 'customA'], ['Drugi kolor (dół hologramu)', 'customB']] as const).map(([label, key]) => (
          <label key={key} className="cfg-row" style={{ cursor: 'pointer' }}>
            <span style={{ fontSize: 14 }}>{label}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="mono" style={{ fontSize: 12.5, color: '#9aa7b0' }}>{look[key]}</span>
              <input type="color" value={look[key]} onChange={e => set({ themeId: 'custom', [key]: e.target.value })} style={{ width: 34, height: 26, border: 'none', background: 'none', padding: 0, cursor: 'pointer' }} />
            </div>
          </label>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="cap">HOLOGRAM</span>
        <div className="cfg-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
          <div className="row"><span style={{ fontSize: 14 }}>Jasność</span><span className="mono" style={{ fontSize: 12.5, color: '#9aa7b0' }}>{look.intensity.toFixed(2)}</span></div>
          <input type="range" min={0.4} max={2} step={0.05} value={look.intensity} onChange={e => set({ intensity: +e.target.value })} />
        </div>
        <div className="cfg-row"><span style={{ fontSize: 14 }}>Kołysanie głowy</span>
          <div className="seg">{[true, false].map(v => <button key={String(v)} onClick={() => set({ sway: v })} style={look.sway === v ? { background: 'rgba(255,255,255,.12)', color: '#fff' } : undefined}>{v ? 'Tak' : 'Nie'}</button>)}</div>
        </div>
      </div>
      <div style={{ flex: 1 }} />
      <span style={{ fontSize: 12.5, color: '#6c7a85', lineHeight: 1.5, textWrap: 'pretty' }}>Stan alarmu zawsze używa czerwieni, niezależnie od motywu.</span>
    </div>
  </>);
}
