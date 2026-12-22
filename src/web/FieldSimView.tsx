import { useEffect, useRef, useState } from 'react';
import { computeOrderParameter, stepKuramoto } from '../cartridges/oscillators/kuramoto.js';
import type { FieldPayload } from '../core/payloads.js';
import { Button, Card, Pill } from './components/ui.js';

export function FieldSimView({
  field,
  oscEnabled,
  onSelect,
}: {
  field: FieldPayload;
  oscEnabled: boolean;
  onSelect: (ids: string[]) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<FieldPayload>(field);
  const [size, setSize] = useState({ w: 480, h: 360 });
  const [running, setRunning] = useState(true);
  const [K, setK] = useState(field.params.K ?? 2.2);
  const [order, setOrder] = useState(() => computeOrderParameter(field.entities));
  const [simTime, setSimTime] = useState(field.t);

  // Plan 01: ResizeObserver drives proportional canvas dimensions with DPR sharpness
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(220, Math.floor(rect.height));
      setSize({ w, h });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    stateRef.current = field;
    setK(field.params.K ?? 2.2);
    setSimTime(field.t);
    setOrder(computeOrderParameter(field.entities));
  }, [field]);

  useEffect(() => {
    let raf = 0;
    let frame = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== size.w * dpr || canvas.height !== size.h * dpr) {
        canvas.width = size.w * dpr;
        canvas.height = size.h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (running && oscEnabled) {
        stateRef.current = stepKuramoto(stateRef.current, 0.03, { K });
      }
      const st = stateRef.current;
      const ord = computeOrderParameter(st.entities);
      if (frame % 6 === 0) {
        setOrder(ord);
        setSimTime(st.t);
      }
      frame++;

      const styles = getComputedStyle(document.documentElement);
      const accent = styles.getPropertyValue('--accent').trim() || 'currentColor';
      const border = styles.getPropertyValue('--border').trim() || 'currentColor';
      const bg = styles.getPropertyValue('--bg').trim() || 'transparent';

      const cx = size.w / 2;
      const cy = size.h / 2;
      const radius = Math.max(48, Math.min(size.w, size.h) * 0.37);

      ctx.clearRect(0, 0, size.w, size.h);

      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      const ox = cx + ord.r * radius * Math.cos(ord.psi);
      const oy = cy + ord.r * radius * Math.sin(ord.psi);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ox, oy);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(ox, oy, 5, 0, Math.PI * 2);
      ctx.fill();

      const dotR = Math.max(6, Math.min(11, radius * 0.075));
      for (const e of st.entities) {
        const th = e.phase ?? 0;
        const px = cx + radius * Math.cos(th);
        const py = cy + radius * Math.sin(th);
        const hue = Math.round(((th % (Math.PI * 2)) / (Math.PI * 2)) * 360);
        ctx.fillStyle = `hsl(${hue}, 62%, 46%)`;
        ctx.beginPath();
        ctx.arc(px, py, dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = bg;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [K, oscEnabled, running, size]);

  return (
    <div className="haha-field-wrap">
      <Card style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.85rem', width: '100%' }}>
        <Button variant="primary" onClick={() => setRunning((r) => !r)} disabled={!oscEnabled}>
          {running && oscEnabled ? 'Pause' : 'Run RK4'}
        </Button>
        <label className="ui-muted" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          K = {K.toFixed(2)}
          <input type="range" min={0} max={5} step={0.1} value={K} onChange={(e) => setK(Number(e.target.value))} />
        </label>
        <span className="haha-kpi">r = {order.r.toFixed(3)}</span>
        <Pill>ψ = {order.psi.toFixed(2)} rad</Pill>
        <Pill>t = {simTime.toFixed(2)}</Pill>
      </Card>
      {!oscEnabled && (
        <Card tone="warn" style={{ width: '100%' }}>
          <code>oscillators</code> module is detached — rendering frozen generic field state.
        </Card>
      )}
      <div
        ref={wrapRef}
        style={{
          flex: 1,
          width: '100%',
          minHeight: '220px',
          border: '1px solid var(--border)',
          borderRadius: 'var(--haha-radius)',
          background: 'var(--card-bg)',
          overflow: 'hidden',
        }}
      >
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', display: 'block' }}
          onClick={() => onSelect(field.entities.map((e) => e.id))}
        />
      </div>
      <div className="ui-muted">
        Fluid <code>ResizeObserver</code> + DPR Canvas2D loop over <code>Field/State</code> — scales cleanly to any viewport.
      </div>
    </div>
  );
}
