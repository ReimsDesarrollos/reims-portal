import { ahora, mes as fmtMes } from "@/lib/formato";

// Línea de cashflow: un monto positivo de ingreso o egreso en un mes (AAAA-MM).
export type LineaCf = { rubro: string; tipo: string; mes: string; monto: number };

// Formato compacto para la matriz: sin decimales y los negativos entre paréntesis.
function importe(n: number, moneda: string) {
  const s = Math.round(Math.abs(n)).toLocaleString("es-AR");
  const p = `${moneda === "USD" ? "US$" : "$"} ${s}`;
  return n < 0 ? `(${p})` : p;
}

function mesActual() {
  return new Date(ahora()).toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).slice(0, 7);
}

// Todos los meses entre el primero y el último (sin huecos), incluyendo el actual si cae en el rango o al lado.
export function rangoMeses(lineas: LineaCf[]) {
  const ms = lineas.map((l) => l.mes).sort();
  if (!ms.length) return [];
  const actual = mesActual();
  let desde = ms[0] < actual ? ms[0] : actual;
  const hasta = ms[ms.length - 1] > actual ? ms[ms.length - 1] : actual;
  const out: string[] = [];
  while (desde <= hasta && out.length < 120) {
    out.push(desde);
    const [a, m] = desde.split("-").map(Number);
    desde = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
  }
  return out;
}

type Fila = { rubro: string; valores: Record<string, number> };

function agrupar(lineas: LineaCf[], tipo: string) {
  const filas = new Map<string, Fila>();
  for (const l of lineas.filter((x) => x.tipo === tipo)) {
    const f = filas.get(l.rubro) ?? { rubro: l.rubro, valores: {} };
    f.valores[l.mes] = (f.valores[l.mes] ?? 0) + l.monto;
    filas.set(l.rubro, f);
  }
  return [...filas.values()].sort((a, b) => a.rubro.localeCompare(b.rubro));
}

const suma = (fs: Fila[], m: string) => fs.reduce((a, f) => a + (f.valores[m] ?? 0), 0);
const total = (f: Fila) => Object.values(f.valores).reduce((a, b) => a + b, 0);

function Celda({ n, moneda, signo, actual }: { n: number; moneda: string; signo?: boolean; actual?: boolean }) {
  const clase = n === 0 ? "cero" : signo ? (n > 0 ? "pos" : "neg") : "";
  return <td className={`${clase} ${actual ? "actual" : ""}`}>{n === 0 ? "–" : importe(n, moneda)}</td>;
}

// Matriz tipo planilla: INGRESOS (verde) · EGRESOS (rojo) · FLUJO NETO · CAJA ACUMULADA
export function MatrizCashflow({ lineas, moneda }: { lineas: LineaCf[]; moneda: string }) {
  const meses = rangoMeses(lineas);
  if (!meses.length) return <p className="text-sm text-reims-profundo/50 py-10 text-center">Sin datos en {moneda}.</p>;
  const actual = mesActual();
  const ing = agrupar(lineas, "ingreso"), egr = agrupar(lineas, "egreso");
  const neto = (m: string) => suma(ing, m) - suma(egr, m);
  const acumulado = meses.map((_, i) => meses.slice(0, i + 1).reduce((a, m) => a + neto(m), 0));
  const tIng = ing.reduce((a, f) => a + total(f), 0), tEgr = egr.reduce((a, f) => a + total(f), 0);

  return (
    <div className="tarjeta overflow-x-auto">
      <table className="cf">
        <thead>
          <tr>
            <th className="concepto">Concepto</th>
            {meses.map((m) => <th key={m} className={m === actual ? "actual" : ""}>{fmtMes(m)}{m === actual && <span className="insignia">ACTUAL</span>}</th>)}
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          <tr className="grupo grupo-ingreso">
            <td className="concepto">↑ Ingresos</td>
            {meses.map((m) => <Celda key={m} n={suma(ing, m)} moneda={moneda} actual={m === actual} />)}
            <Celda n={tIng} moneda={moneda} />
          </tr>
          {ing.map((f) => (
            <tr key={"i" + f.rubro} className="sub">
              <td className="concepto">{f.rubro}</td>
              {meses.map((m) => <td key={m} className={`${f.valores[m] ? "v-ingreso" : "cero"} ${m === actual ? "actual" : ""}`}>{f.valores[m] ? importe(f.valores[m], moneda) : "–"}</td>)}
              <td className="v-ingreso">{importe(total(f), moneda)}</td>
            </tr>
          ))}
          <tr className="grupo grupo-egreso">
            <td className="concepto">↓ Egresos</td>
            {meses.map((m) => <Celda key={m} n={-suma(egr, m)} moneda={moneda} actual={m === actual} />)}
            <Celda n={-tEgr} moneda={moneda} />
          </tr>
          {egr.map((f) => (
            <tr key={"e" + f.rubro} className="sub">
              <td className="concepto">{f.rubro}</td>
              {meses.map((m) => <td key={m} className={`${f.valores[m] ? "v-egreso" : "cero"} ${m === actual ? "actual" : ""}`}>{f.valores[m] ? importe(-f.valores[m], moneda) : "–"}</td>)}
              <td className="v-egreso">{importe(-total(f), moneda)}</td>
            </tr>
          ))}
          <tr className="neto">
            <td className="concepto">Flujo neto</td>
            {meses.map((m) => <Celda key={m} n={neto(m)} moneda={moneda} signo actual={m === actual} />)}
            <Celda n={tIng - tEgr} moneda={moneda} signo />
          </tr>
          <tr className="acumulado">
            <td className="concepto">Caja acumulada</td>
            {meses.map((m, i) => <Celda key={m} n={acumulado[i]} moneda={moneda} signo actual={m === actual} />)}
            <td />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function Doble({ p, r, signo, act, moneda }: { p: number; r: number; signo: number; act: boolean; moneda: string }) {
  const pct = p ? Math.min(100, Math.round((r / p) * 100)) : 0;
  return (
    <td className={act ? "actual" : ""}>
      <div className={p === 0 ? "cero" : "text-reims-profundo/60"} title="Proyectado">{p === 0 ? "–" : importe(signo * p, moneda)}</div>
      <div className={r === 0 ? "cero" : signo > 0 ? "pos" : "neg"} title="Real">{r === 0 ? "–" : importe(signo * r, moneda)}</div>
      {p !== 0 && <div className="barra" title={`${pct}% ejecutado`}><i style={{ width: `${pct}%` }} /></div>}
    </td>
  );
}

// Comparativo: en cada celda, proyectado arriba, real abajo y una barra con el % ejecutado.
export function MatrizComparativa({ proyectado, real, moneda }: { proyectado: LineaCf[]; real: LineaCf[]; moneda: string }) {
  const meses = rangoMeses([...proyectado, ...real]);
  if (!meses.length) return <p className="text-sm text-reims-profundo/50 py-10 text-center">Sin datos en {moneda}.</p>;
  const actual = mesActual();
  const filas = (tipo: string) => {
    const rubros = [...new Set([...proyectado, ...real].filter((l) => l.tipo === tipo).map((l) => l.rubro))].sort();
    const val = (ls: LineaCf[], r: string, m: string) => ls.filter((l) => l.tipo === tipo && l.rubro === r && l.mes === m).reduce((a, l) => a + l.monto, 0);
    return rubros.map((r) => ({ rubro: r, p: (m: string) => val(proyectado, r, m), r: (m: string) => val(real, r, m) }));
  };
  const ing = filas("ingreso"), egr = filas("egreso");
  const tot = (fs: ReturnType<typeof filas>, k: "p" | "r", m: string) => fs.reduce((a, f) => a + f[k](m), 0);

  const bloque = (titulo: string, fs: ReturnType<typeof filas>, signo: number, clase: string) => (
    <>
      <tr className={`grupo ${clase}`}>
        <td className="concepto">{titulo}</td>
        {meses.map((m) => <Doble key={m} p={tot(fs, "p", m)} r={tot(fs, "r", m)} signo={signo} act={m === actual} moneda={moneda} />)}
      </tr>
      {fs.map((f) => (
        <tr key={titulo + f.rubro} className="sub">
          <td className="concepto">{f.rubro}</td>
          {meses.map((m) => <Doble key={m} p={f.p(m)} r={f.r(m)} signo={signo} act={m === actual} moneda={moneda} />)}
        </tr>
      ))}
    </>
  );

  const netoP = (m: string) => tot(ing, "p", m) - tot(egr, "p", m), netoR = (m: string) => tot(ing, "r", m) - tot(egr, "r", m);
  const accP = meses.map((_, i) => meses.slice(0, i + 1).reduce((a, m) => a + netoP(m), 0));
  const accR = meses.map((_, i) => meses.slice(0, i + 1).reduce((a, m) => a + netoR(m), 0));
  return (
    <div className="tarjeta overflow-x-auto">
      <div className="flex gap-4 text-xs px-4 pt-3 text-reims-profundo/70">
        <span>Arriba: <b className="text-reims-profundo/60">proyectado</b></span>
        <span>Abajo: <b className="text-[var(--color-ingreso)]">real</b> (verde si entra, rojo si sale)</span>
        <span>Barra: % ejecutado</span>
      </div>
      <table className="cf">
        <thead>
          <tr>
            <th className="concepto">Concepto</th>
            {meses.map((m) => <th key={m} className={m === actual ? "actual" : ""}>{fmtMes(m)}{m === actual && <span className="insignia">ACTUAL</span>}</th>)}
          </tr>
        </thead>
        <tbody>
          {bloque("↑ Ingresos", ing, 1, "grupo-ingreso")}
          {bloque("↓ Egresos", egr, -1, "grupo-egreso")}
          <tr className="neto">
            <td className="concepto">Flujo neto</td>
            {meses.map((m) => {
              const p = tot(ing, "p", m) - tot(egr, "p", m), r = tot(ing, "r", m) - tot(egr, "r", m);
              return (
                <td key={m} className={m === actual ? "actual" : ""}>
                  <div className={p === 0 ? "cero" : "text-reims-profundo/60"}>{p === 0 ? "–" : importe(p, moneda)}</div>
                  <div className={r === 0 ? "cero" : r > 0 ? "pos" : "neg"}>{r === 0 ? "–" : importe(r, moneda)}</div>
                </td>
              );
            })}
          </tr>
          <tr className="acumulado">
            <td className="concepto">Caja acumulada</td>
            {meses.map((m, i) => (
              <td key={m} className={m === actual ? "actual" : ""}>
                <div className="text-reims-profundo/60">{importe(accP[i], moneda)}</div>
                <div className={accR[i] >= 0 ? "pos" : "neg"}>{importe(accR[i], moneda)}</div>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
