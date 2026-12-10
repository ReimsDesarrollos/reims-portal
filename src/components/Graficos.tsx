import { mes as fmtMes } from "@/lib/formato";

// Barras agrupadas de ingresos y egresos por mes (SVG simple, sin dependencias)
export function BarrasMensuales({ datos }: { datos: { mes: string; ingresos: number; egresos: number }[] }) {
  if (!datos.length) return <p className="text-sm text-reims-profundo/50 py-10 text-center">Sin movimientos todavía.</p>;
  const max = Math.max(1, ...datos.flatMap((d) => [d.ingresos, d.egresos]));
  const ancho = 640, alto = 200, paso = ancho / datos.length, barra = Math.min(18, paso / 3);
  return (
    <div>
      <svg viewBox={`0 0 ${ancho} ${alto + 24}`} className="w-full h-auto" role="img" aria-label="Ingresos y egresos por mes">
        <line x1="0" x2={ancho} y1={alto} y2={alto} stroke="#dfe6e4" />
        {datos.map((d, i) => {
          const x = i * paso + paso / 2;
          const hi = (d.ingresos / max) * (alto - 10), he = (d.egresos / max) * (alto - 10);
          return (
            <g key={d.mes}>
              <rect x={x - barra - 1} y={alto - hi} width={barra} height={hi} rx="2" fill="#417a77"><title>{`Ingresos ${fmtMes(d.mes)}: ${d.ingresos.toLocaleString("es-AR")}`}</title></rect>
              <rect x={x + 1} y={alto - he} width={barra} height={he} rx="2" fill="#1f3533" opacity="0.35"><title>{`Egresos ${fmtMes(d.mes)}: ${d.egresos.toLocaleString("es-AR")}`}</title></rect>
              <text x={x} y={alto + 16} textAnchor="middle" fontSize="10" fill="#5b726f">{fmtMes(d.mes)}</text>
            </g>
          );
        })}
      </svg>
      <div className="flex gap-4 text-xs mt-1">
        <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm bg-reims inline-block" /> Ingresos</span>
        <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm bg-reims-profundo/35 inline-block" /> Egresos</span>
      </div>
    </div>
  );
}

export function Indicador({ titulo, valor, detalle }: { titulo: string; valor: React.ReactNode; detalle?: React.ReactNode }) {
  return (
    <div className="tarjeta p-5">
      <p className="etiqueta">{titulo}</p>
      <p className="text-2xl font-light mt-2 text-reims-profundo tabular-nums">{valor}</p>
      {detalle && <p className="text-xs text-reims-profundo/60 mt-1">{detalle}</p>}
    </div>
  );
}

export function Progreso({ valor }: { valor: number }) {
  const v = Math.max(0, Math.min(100, valor));
  return <div className="h-2 rounded-full bg-reims-claro overflow-hidden"><div className="h-full bg-reims" style={{ width: `${v}%` }} /></div>;
}
