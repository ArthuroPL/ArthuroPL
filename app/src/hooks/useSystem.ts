import { useEffect, useState } from 'react';

export interface SysInfo { cpu: number; ramUsedGb: number; ramTotalGb: number; gpu: number | null; netMbps: number }

export function useSystem() {
  const [info, setInfo] = useState<SysInfo | null>(null);
  const [spark, setSpark] = useState<number[]>(Array(16).fill(0));
  const [online, setOnline] = useState(true);
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const r = await fetch('/api/system');
        if (!r.ok) throw new Error(String(r.status));
        const d: SysInfo = await r.json();
        if (!alive) return;
        setInfo(d); setOnline(true); setSpark(s => [...s.slice(1), d.cpu]);
      } catch { if (alive) setOnline(false); }
    };
    tick();
    const t = setInterval(tick, 1500);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return { info, spark, online };
}
