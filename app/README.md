# JARVIS

Vite + React + TS (front) i Express (`server/`).

    cp .env.example .env     # wpisz ANTHROPIC_API_KEY (+ opcjonalnie miasto/współrzędne)
    npm install
    npm run dev              # front :5173, API :8787

- Prawdziwe dane: pogoda (Open-Meteo), status systemu (`systeminformation`), mowa (Web Speech API, pl-PL, najlepiej Chrome/Edge), odpowiedzi (Claude przez `/api/chat`).
- Dane przykładowe: kalendarz i dom — `src/lib/home.ts`.
- Postać: `public/assets/figure.png` (wycięta z grafiki). Warstwy i animacja: `src/components/FigureHead.tsx`.
