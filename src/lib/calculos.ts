export function sumarPorMoneda(filas: Record<string, unknown>[], col: string, monedaPorDefecto = "ARS") {
  const res: Record<string, number> = {};
  for (const f of filas) {
    const m = String(f.moneda ?? monedaPorDefecto);
    res[m] = (res[m] ?? 0) + Number(f[col] ?? 0);
  }
  return res;
}

export function textoMonedas(sumas: Record<string, number>) {
  const partes = Object.entries(sumas).filter(([, v]) => v !== 0);
  if (!partes.length) return "$ 0";
  return partes.map(([m, v]) => `${m === "USD" ? "US$" : "$"} ${v.toLocaleString("es-AR", { maximumFractionDigits: 0 })}`).join(" · ");
}

// Agrupa movimientos {fecha|mes, tipo, monto} por mes
export function porMes(filas: { mes: string; ingresos: number; egresos: number }[]) {
  const mapa = new Map<string, { mes: string; ingresos: number; egresos: number }>();
  for (const f of filas) {
    const k = f.mes.slice(0, 7);
    const a = mapa.get(k) ?? { mes: k + "-01", ingresos: 0, egresos: 0 };
    a.ingresos += Number(f.ingresos); a.egresos += Number(f.egresos);
    mapa.set(k, a);
  }
  return [...mapa.values()].sort((a, b) => a.mes.localeCompare(b.mes));
}
