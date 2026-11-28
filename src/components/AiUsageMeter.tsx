'use client';

import { useEffect, useState } from 'react';
import { AI_USAGE_CHANGED, type AiUsage } from '@/lib/ai-usage';

type Snapshot = { usage: AiUsage; deadline: number };

export function AiUsageMeter() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    let active = true;
    let controller: AbortController | undefined;
    let expiry: ReturnType<typeof setTimeout> | undefined;
    let queued = false;
    async function refresh() {
      if (controller) { queued = true; return; }
      const request = new AbortController();
      controller = request;
      try {
        const response = await fetch('/api/ai/usage', { cache: 'no-store', signal: request.signal });
        if (!response.ok) throw new Error('usage unavailable');
        const body = await response.json() as { ok: boolean; usage: AiUsage };
        if (!body.ok || !body.usage) throw new Error('usage unavailable');
        if (!active || request.signal.aborted) return;
        const usage = body.usage;
        setSnapshot({ usage, deadline: performance.now() + usage.minuteRetryMs });
        setSeconds(Math.ceil(usage.minuteRetryMs / 1000));
        setFailed(false);
        clearTimeout(expiry);
        const delays = [usage.dayResetMs, usage.nextExpiryMs].filter(n => n > 0);
        if (delays.length) expiry = setTimeout(() => void refresh(), Math.min(...delays) + 250);
      } catch {
        if (active && !request.signal.aborted) { setFailed(true); setSnapshot(null); }
      } finally {
        controller = undefined;
        if (active && queued) { queued = false; void refresh(); }
      }
    }
    void refresh();
    const poll = setInterval(() => { if (document.visibilityState === 'visible') void refresh(); }, 10000);
    const onVisible = () => { if (document.visibilityState === 'visible') void refresh(); };
    const onChange = () => void refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(AI_USAGE_CHANGED, onChange);
    return () => {
      active = false; controller?.abort(); clearTimeout(expiry); clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(AI_USAGE_CHANGED, onChange);
    };
  }, []);
  useEffect(() => {
    if (!snapshot || !snapshot.usage.minuteRetryMs) return;
    const timer = setInterval(() => setSeconds(Math.max(0, Math.ceil((snapshot.deadline - performance.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [snapshot]);
  const usage = snapshot?.usage;
  return <section className="ai-usage-meter" aria-label="Cota de inteligência artificial">
    <strong>Uso de IA</strong>
    {!usage ? <small>{failed ? 'Cota indisponível. Atualizando…' : 'Consultando cota…'}</small> : <>
      <div className="ai-usage-row"><span>Hoje</span><b>{usage.dayUsed}/{usage.dayLimit}</b></div>
      <progress aria-label="Solicitações diárias utilizadas" max={usage.dayLimit} value={usage.dayUsed} />
      <small>{Math.max(0, usage.dayLimit - usage.dayUsed)} restantes · renova às 21h (Brasília)</small>
      <div className="ai-usage-row"><span>Últimos 60s</span><b>{usage.minuteUsed}/{usage.minuteLimit}</b></div>
      <progress aria-label="Solicitações nos últimos 60 segundos" max={usage.minuteLimit} value={usage.minuteUsed} />
      {usage.globalBlocked || usage.dayUsed >= usage.dayLimit ? <small className="ai-usage-warning">Limite diário atingido.</small> : usage.minuteUsed >= usage.minuteLimit ? <small className="ai-usage-warning">{seconds > 0 ? `Aguarde ${seconds}s.` : 'Verificando liberação…'}</small> : <small>{Math.max(0, usage.minuteLimit - usage.minuteUsed)} disponíveis agora</small>}
    </>}
  </section>;
}
