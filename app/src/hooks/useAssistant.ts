import { useCallback, useEffect, useRef, useState } from 'react';
import type { Status, Turn } from '../lib/types';

/* eslint-disable @typescript-eslint/no-explicit-any */
const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
export const speechSupported = !!SR;

export function useAssistant() {
  const [status, setStatus] = useState<Status>('idle');
  const [user, setUser] = useState('');
  const [reply, setReply] = useState('');
  const [notice, setNotice] = useState('');
  const [history, setHistory] = useState<Turn[]>([]);
  const hist = useRef<Turn[]>([]);
  const run = useRef(0); // token bieżącej interakcji; zmiana = anulowanie
  const rec = useRef<any>(null);
  const timers = useRef<number[]>([]);

  const stopAll = useCallback(() => {
    run.current++;
    timers.current.forEach(t => { clearTimeout(t); clearInterval(t); }); timers.current = [];
    try { rec.current?.abort(); } catch { /* noop */ }
    rec.current = null;
    speechSynthesis.cancel();
  }, []);
  useEffect(() => stopAll, [stopAll]);

  const after = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };

  const fail = useCallback((id: number, msg: string) => {
    if (id !== run.current) return;
    setStatus('error'); setReply(msg);
    after(3000, () => { if (id === run.current) { setStatus('idle'); setReply(''); setUser(''); } });
  }, []);

  const speak = useCallback((id: number, text: string, onDone: () => void) => {
    // pisanie napisów w tempie mowy; zakończenie po końcu syntezy (lub po czasie, gdy brak głosu)
    let i = 0, ended = false;
    const finish = () => { if (ended || id !== run.current) return; ended = true; onDone(); };
    const iv = window.setInterval(() => { i++; setReply(text.slice(0, i)); if (i >= text.length) clearInterval(iv); }, 45);
    timers.current.push(iv);
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'pl-PL';
      const v = speechSynthesis.getVoices().find(x => x.lang.toLowerCase().startsWith('pl'));
      if (v) u.voice = v;
      u.onend = () => { setReply(text); after(900, finish); };
      u.onerror = () => after(text.length * 45 + 900, finish);
      speechSynthesis.speak(u);
    } else after(text.length * 45 + 900, finish);
  }, []);

  const ask = useCallback(async (text: string) => {
    const id = ++run.current;
    setUser(text); setReply(''); setStatus('thinking');
    try {
      const messages = [...hist.current.flatMap(t => [{ role: 'user', content: t.q }, { role: 'assistant', content: t.a }]), { role: 'user', content: text }];
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }) });
      const d = await r.json().catch(() => ({}));
      if (id !== run.current) return;
      if (!r.ok || !d.text) return fail(id, d.error || 'Brak odpowiedzi serwera.');
      setStatus('speaking');
      speak(id, d.text, () => {
        hist.current = [...hist.current, { q: text, a: d.text }].slice(-6);
        setHistory(hist.current.slice(-3));
        setStatus('idle');
      });
    } catch { fail(id, 'Nie można połączyć się z serwerem JARVIS.'); }
  }, [fail, speak]);

  /** Spacja / mikrofon: jeśli trwa interakcja — przerywa; inaczej zaczyna słuchać. */
  const talk = useCallback(() => {
    if (status !== 'idle') { stopAll(); setStatus('idle'); setUser(''); setReply(''); return; }
    if (!SR) { setNotice('Ta przeglądarka nie obsługuje rozpoznawania mowy — wpisz polecenie poniżej.'); return; }
    setNotice(''); setUser(''); setReply('');
    const id = ++run.current;
    const r = new SR();
    r.lang = 'pl-PL'; r.interimResults = true; r.continuous = false;
    let final = '';
    r.onresult = (e: any) => {
      if (id !== run.current) return;
      let t = ''; for (let i = 0; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) final = t; }
      setUser(t);
    };
    r.onerror = (e: any) => {
      if (id !== run.current) return;
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') fail(id, 'Brak dostępu do mikrofonu.');
      else { setStatus('idle'); setNotice(e.error === 'no-speech' ? 'Nic nie usłyszałem.' : ''); }
    };
    r.onend = () => { if (id !== run.current) return; const t = (final || '').trim(); if (t) void ask(t); else setStatus(s => (s === 'listening' ? 'idle' : s)); };
    rec.current = r; setStatus('listening');
    try { r.start(); } catch { setStatus('idle'); }
  }, [status, stopAll, ask, fail]);

  /** Ręczne ustawienie stanu (podgląd, klawisze 1–5). */
  const force = useCallback((s: Status) => { stopAll(); setStatus(s); if (s !== 'idle') setNotice(''); }, [stopAll]);

  return { status, user, reply, notice, history, talk, ask, force };
}
