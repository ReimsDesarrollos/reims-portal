import Link from "next/link";
import { notFound } from "next/navigation";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { BarrasMensuales, Indicador, Progreso } from "@/components/Graficos";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { porMes, sumarPorMoneda, textoMonedas } from "@/lib/calculos";
import { fecha, legible } from "@/lib/formato";

export const metadata = { title: "Dashboard" };

export default async function Dashboard({ params }: { params: Promise<{ pid: string }> }) {
  const { pid } = await params;
  const u = await usuarioActual();
  if (!u.puede("dashboard")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const [proy, partidas, docs, pagos, cobros, aportes, unidades, flujo, pendOC, pendOP, tareas, crono] = await Promise.all([
    s.from("proyectos").select("*").eq("id", pid).single(),
    s.from("presupuesto_partidas").select("total, es_base0").eq("proyecto_id", pid),
    s.from("documentos_proveedor").select("total, moneda, tipo").eq("proyecto_id", pid).neq("tipo", "remito").neq("estado", "anulado"),
    s.from("pagos_proveedor").select("monto, moneda").eq("proyecto_id", pid),
    s.from("cobranzas").select("monto, moneda").eq("proyecto_id", pid),
    s.from("movimientos_inversor").select("monto, moneda, tipo").eq("proyecto_id", pid),
    s.from("unidades").select("estado, precio_lista, moneda").eq("proyecto_id", pid),
    s.from("cashflow_real").select("mes, ingresos, egresos").eq("proyecto_id", pid),
    s.from("ordenes_compra").select("id", { count: "exact", head: true }).eq("proyecto_id", pid).eq("estado", "pendiente_aprobacion"),
    s.from("ordenes_pago").select("id", { count: "exact", head: true }).eq("proyecto_id", pid).eq("estado", "pendiente_aprobacion"),
    s.from("tareas").select("titulo, vencimiento, prioridad").eq("proyecto_id", pid).neq("estado", "hecha").order("vencimiento", { nullsFirst: false }).limit(6),
    s.from("cronograma_tareas").select("avance_pct, inicio, fin").eq("proyecto_id", pid),
  ]);
  const p = proy.data;
  if (!p) notFound();
  const presupuesto = (partidas.data ?? []).filter((x) => x.es_base0).reduce((a, x) => a + Number(x.total), 0);
  const facturado = sumarPorMoneda((docs.data ?? []).map((d) => ({ ...d, total: d.tipo === "nota_credito" ? -d.total : d.total })), "total");
  const uds = unidades.data ?? [];
  const vendidas = uds.filter((x) => x.estado === "vendida").length;
  const dias = (crono.data ?? []).map((t) => (new Date(t.fin).getTime() - new Date(t.inicio).getTime()) / 864e5 + 1);
  const avanceObra = dias.length ? (crono.data ?? []).reduce((a, t, i) => a + Number(t.avance_pct) * dias[i], 0) / dias.reduce((a, b) => a + b, 0) : 0;
  const meses = porMes((flujo.data ?? []).map((f) => ({ mes: f.mes, ingresos: Number(f.ingresos), egresos: Number(f.egresos) }))).slice(-12);
  const pendientes = (pendOC.count ?? 0) + (pendOP.count ?? 0);

  return (
    <>
      <Encabezado etiqueta="Dashboard" titulo={p.nombre} descripcion={[p.direccion, p.ciudad].filter(Boolean).join(", ") || undefined}>
        <Link href={`/p/${pid}/cashflow?vista=comparativo`} className="boton-sec">Ver cashflow</Link>
      </Encabezado>
      <div className="p-8 space-y-6">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Indicador titulo="Presupuesto base 0" valor={textoMonedas({ [p.moneda]: presupuesto })} detalle={`${(partidas.data ?? []).length} partidas`} />
          <Indicador titulo="Facturado por proveedores" valor={textoMonedas(facturado)}
            detalle={presupuesto ? `${Math.round(((facturado[p.moneda] ?? 0) / presupuesto) * 100)}% del presupuesto` : undefined} />
          <Indicador titulo="Pagado a proveedores" valor={textoMonedas(sumarPorMoneda(pagos.data ?? [], "monto"))} />
          <Indicador titulo="Cobrado a clientes" valor={textoMonedas(sumarPorMoneda(cobros.data ?? [], "monto"))} />
          <Indicador titulo="Aportes netos de inversores" valor={textoMonedas(sumarPorMoneda((aportes.data ?? []).map((a) => ({ ...a, monto: a.tipo === "retiro" ? -a.monto : a.monto })), "monto"))} />
          <Indicador titulo="Unidades vendidas" valor={`${vendidas} / ${uds.length}`}
            detalle={`${uds.filter((x) => x.estado === "reservada").length} reservadas · ${uds.filter((x) => x.estado === "disponible").length} disponibles`} />
          <div className="tarjeta p-5">
            <p className="etiqueta">Avance de obra</p>
            <p className="text-2xl font-light mt-2">{Math.round(avanceObra)}%</p>
            <div className="mt-2"><Progreso valor={avanceObra} /></div>
          </div>
          <Indicador titulo="Pendientes de aprobación" valor={pendientes} detalle={`${pendOC.count ?? 0} órdenes de compra · ${pendOP.count ?? 0} órdenes de pago`} />
        </div>
        <div className="grid xl:grid-cols-3 gap-6">
          <section className="tarjeta p-5 xl:col-span-2">
            <h2 className="font-medium mb-4">Flujo de fondos real (últimos 12 meses)</h2>
            <BarrasMensuales datos={meses} />
          </section>
          <section className="tarjeta p-5">
            <h2 className="font-medium mb-3">Próximas tareas</h2>
            <ul className="space-y-2 text-sm">
              {(tareas.data ?? []).map((t, i) => (
                <li key={i} className="flex justify-between gap-3"><span>{t.titulo}</span><span className="text-reims-profundo/60 whitespace-nowrap">{fecha(t.vencimiento) || legible(t.prioridad)}</span></li>
              ))}
              {!tareas.data?.length && <li className="text-reims-profundo/50">Sin tareas pendientes.</li>}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
