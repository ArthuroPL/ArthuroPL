# JARVIS

Vite + React + TS (front) i Express (`server/`).

    cp .env.example .env     # wpisz ANTHROPIC_API_KEY (+ opcjonalnie miasto/współrzędne)
    npm install
    npm run dev              # front :5173, API :8787

- Prawdziwe dane: pogoda (Open-Meteo), status systemu (`systeminformation`), mowa (Web Speech API, pl-PL, najlepiej Chrome/Edge), odpowiedzi (Claude przez `/api/chat`).
- Dane przykładowe: kalendarz i dom — `src/lib/home.ts`.
- Postać: kadry w `public/assets/poses/` (wycięte z Twoich zdjęć). Lista ujęć, kąty i punkty ust: `src/components/FigureHead.tsx` (`POSES`). Obrót za kursorem = przenikanie ujęć, „Myśli” = pełny obrót.
