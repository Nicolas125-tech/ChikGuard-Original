import React, { useState, useEffect } from 'react';

// ── Relógio do cabeçalho ────────────────────────────────────────────────────
// Componente próprio com estado interno: atualiza sozinho a cada 30 s,
// sem re-renderizar o Dashboard inteiro a cada tick.
export default function Clock() {
  const [time, setTime] = useState(() =>
    new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  );

  useEffect(() => {
    const updateClock = () => {
      setTime(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    };
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-400 font-mono tabular-nums bg-slate-800/40 px-3 py-1.5 rounded-lg border border-slate-800/50">
      {time}
    </div>
  );
}
