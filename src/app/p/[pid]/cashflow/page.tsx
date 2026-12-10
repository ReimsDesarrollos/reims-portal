import Link from "next/link";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { BarrasMensuales } from "@/components/Graficos";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { dinero, mes } from "@/lib/formato";

export const metadata = { title: "Cashflow" };

type Linea = { rubro: string; tipo: string; mes: string; monto: number };

function matriz(lineas: Linea[]) {
  const meses = [...new Set(lineas.map((l) => l.mes))].sort();
  const filas = new Map<string, { rubro: string; tipo: string; valores: Record<string, number> }>();
  for (const l of lineas) {
    const k = l.tipo + "|" + l.rubro;
    const f = filas.get(k) ?? { rubro: l.rubro, tipo: l.tipo, valores: {} };
    f.valores[l.mes] = (f.valores[l.mes] ?? 0) + l.monto;
    filas.set(k, f);
  }
  const orden = [...filas.values()].sort((a, b) => a.tipo.localeCompare(b.tipo) * -1 || a.rubro.localeCompare(b.rubro));
  return { meses, filas: orden };
}

export default async function Cashflow({ params, searchParams }: { params: Promise<{ pid: string }>; searchParams: Promise<{ vista?: string; moneda?: string }> }) {
  const { pid } = await params;
  const { vista = "proyectado", moneda: monedaQ } = await searchParams;
  const u = await usuarioActual();
  if (!u.puede("cashflow")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const { data: proy } = await s.from("proyectos").select("moneda").eq("id", pid).single();
  const moneda = monedaQ ?? proy?.moneda ?? "ARS";
  const [{ data: rubros }, { data: proyectado }, { data: real }] = await Promise.all([
    s.from("rubros").select("id, nombre"),
    s.from("cashflow_proyectado").select("rubro_id, tipo, mes, monto").eq("proyecto_id", pid).eq("moneda", moneda),
    s.from("movimientos_tesoreria").select("rubro_id, tipo, fecha, monto").eq("proyecto_id", pid).eq("moneda", moneda),
  ]);
  const nombre = (id: string | null) => rubros?.find((r) => r.id === id)?.nombre ?? "Sin rubro";
  const lp: Linea[] = (proyectado ?? []).map((x) => ({ rubro: nombre(x.rubro_id), tipo: x.tipo, mes: String(x.mes).slice(0, 7), monto: Number(x.monto) }));
  const lr: Linea[] = (real ?? []).map((x) => ({ rubro: nombre(x.rubro_id), tipo: x.tipo, mes: String(x.fecha).slice(0, 7), monto: Number(x.monto) }));
  const titulos: Record<string, string> = { proyectado: "Cashflow proyectado", real: "Cashflow real", comparativo: "Proyectado vs real" };
  const tab = (v: string) => `/p/${pid}/cashflow?vista=${v}&moneda=${moneda}`;

  const neto = (ls: Linea[], m: string) => ls.filter((l) => l.mes === m).reduce((a, l) => a + (l.tipo === "ingreso" ? l.monto : -l.monto), 0);

  return (
    <>
      <Encabezado etiqueta="Tableros" titulo={titulos[vista] ?? "Cashflow"} descripcion="El proyectado se carga en 'Carga de proyección'. El real sale de las operaciones de tesorería (incluye pagos, cobranzas y aportes).">
        {["ARS", "USD"].map((m) => <Link key={m} href={`/p/${pid}/cashflow?vista=${vista}&moneda=${m}`} className={m === moneda ? "boton" : "boton-sec"}>{m}</Link>)}
      </Encabezado>
      <div className="p-8 space-y-6">
        <div className="flex gap-2">
          {Object.entries(titulos).map(([v, t]) => <Link key={v} href={tab(v)} className={v === vista ? "boton" : "boton-sec"}>{t}</Link>)}
        </div>
        {vista === "comparativo" ? (() => {
          const meses = [...new Set([...lp, ...lr].map((l) => l.mes))].sort();
          let accP = 0, accR = 0;
          return (
            <>
              <section className="tarjeta p-5">
                <BarrasMensuales datos={meses.map((m) => ({ mes: m + "-01", ingresos: Math.max(0, neto(lp, m)), egresos: Math.max(0, neto(lr, m)) }))} />
                <p className="text-xs text-reims-profundo/60 mt-1">En este gráfico, verde = neto proyectado positivo y gris = neto real positivo de cada mes.</p>
              </section>
              <div className="tarjeta overflow-x-auto">
                <table className="tabla">
                  <thead><tr><th>Mes</th><th className="num">Neto proyectado</th><th className="num">Neto real</th><th className="num">Desvío</th><th className="num">Acumulado proyectado</th><th className="num">Acumulado real</th></tr></thead>
                  <tbody>
                    {meses.map((m) => {
                      const p = neto(lp, m), r = neto(lr, m); accP += p; accR += r;
                      return (
                        <tr key={m}><td>{mes(m)}</td><td className="num">{dinero(p, moneda)}</td><td className="num">{dinero(r, moneda)}</td>
                          <td className={`num ${r - p < 0 ? "text-red-700" : "text-emerald-700"}`}>{dinero(r - p, moneda)}</td>
                          <td className="num">{dinero(accP, moneda)}</td><td className="num">{dinero(accR, moneda)}</td></tr>
                      );
                    })}
                    {!meses.length && <tr><td colSpan={6} className="text-center py-10 text-reims-profundo/50">Sin datos en {moneda}.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          );
        })() : (() => {
          const { meses, filas } = matriz(vista === "real" ? lr : lp);
          return (
            <div className="tarjeta overflow-x-auto">
              <table className="tabla">
                <thead><tr><th>Rubro</th>{meses.map((m) => <th key={m} className="num">{mes(m)}</th>)}<th className="num">Total</th></tr></thead>
                <tbody>
                  {filas.map((f) => (
                    <tr key={f.tipo + f.rubro}>
                      <td><span className={f.tipo === "ingreso" ? "text-emerald-700" : ""}>{f.tipo === "ingreso" ? "↑" : "↓"}</span> {f.rubro}</td>
                      {meses.map((m) => <td key={m} className="num">{f.valores[m] ? dinero(f.valores[m], moneda) : ""}</td>)}
                      <td className="num font-medium">{dinero(Object.values(f.valores).reduce((a, b) => a + b, 0), moneda)}</td>
                    </tr>
                  ))}
                  {!filas.length && <tr><td colSpan={meses.length + 2} className="text-center py-10 text-reims-profundo/50">Sin datos en {moneda}.</td></tr>}
                </tbody>
                {filas.length > 0 && (
                  <tfoot><tr className="font-semibold"><td>Neto del mes</td>
                    {meses.map((m) => <td key={m} className="num">{dinero(neto(vista === "real" ? lr : lp, m), moneda)}</td>)}<td /></tr></tfoot>
                )}
              </table>
            </div>
          );
        })()}
      </div>
    </>
  );
}
