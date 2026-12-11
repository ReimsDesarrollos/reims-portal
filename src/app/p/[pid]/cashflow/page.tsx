import Link from "next/link";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { BarrasMensuales } from "@/components/Graficos";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { MatrizCashflow, MatrizComparativa, rangoMeses, type LineaCf } from "@/components/MatrizCashflow";

export const metadata = { title: "Cashflow" };

type Linea = LineaCf;

// Ingresos y egresos por mes para el gráfico
function meses12(ls: Linea[]) {
  return rangoMeses(ls).map((m) => ({
    mes: m + "-01",
    ingresos: ls.filter((l) => l.mes === m && l.tipo === "ingreso").reduce((a, l) => a + l.monto, 0),
    egresos: ls.filter((l) => l.mes === m && l.tipo === "egreso").reduce((a, l) => a + l.monto, 0),
  }));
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
    s.from("movimientos_tesoreria").select("rubro_id, tipo, fecha, monto, origen, transferencia_id").eq("proyecto_id", pid).eq("moneda", moneda),
  ]);
  const nombre = (id: string | null) => rubros?.find((r) => r.id === id)?.nombre ?? "Sin rubro";
  const lp: Linea[] = (proyectado ?? []).map((x) => ({ rubro: nombre(x.rubro_id), tipo: x.tipo, mes: String(x.mes).slice(0, 7), monto: Number(x.monto) }));
  // Lo real se agrupa por rubro; si no tiene, por el origen del movimiento.
  const categoria = (x: { rubro_id: string | null; origen: string | null; transferencia_id: string | null }) =>
    x.rubro_id ? nombre(x.rubro_id)
    : x.origen === "inversor" ? "Aportes de inversores"
    : x.origen === "cobranza" ? "Ventas de unidades"
    : x.origen === "pago" ? "Pagos a proveedores"
    : x.transferencia_id ? "Cambio de moneda / transferencias"
    : "Otros movimientos";
  const lr: Linea[] = (real ?? []).map((x) => ({ rubro: categoria(x), tipo: x.tipo, mes: String(x.fecha).slice(0, 7), monto: Number(x.monto) }));
  const titulos: Record<string, string> = { proyectado: "Cashflow proyectado", real: "Cashflow real", comparativo: "Proyectado vs real" };
  const tab = (v: string) => `/p/${pid}/cashflow?vista=${v}&moneda=${moneda}`;

  return (
    <>
      <Encabezado etiqueta="Tableros" titulo={titulos[vista] ?? "Cashflow"} descripcion="El proyectado se carga en 'Carga de proyección'. El real sale de las operaciones de tesorería (incluye pagos, cobranzas y aportes).">
        {["ARS", "USD"].map((m) => <Link key={m} href={`/p/${pid}/cashflow?vista=${vista}&moneda=${m}`} className={m === moneda ? "boton" : "boton-sec"}>{m}</Link>)}
      </Encabezado>
      <div className="p-8 space-y-6">
        <div className="flex gap-2">
          {Object.entries(titulos).map(([v, t]) => <Link key={v} href={tab(v)} className={v === vista ? "boton" : "boton-sec"}>{t}</Link>)}
        </div>
        <section className="tarjeta p-5">
          <BarrasMensuales datos={meses12(vista === "proyectado" ? lp : lr)} />
        </section>
        {vista === "comparativo"
          ? <MatrizComparativa proyectado={lp} real={lr} moneda={moneda} />
          : <MatrizCashflow lineas={vista === "real" ? lr : lp} moneda={moneda} />}
      </div>
    </>
  );
}
