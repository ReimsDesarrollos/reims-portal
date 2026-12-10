import Link from "next/link";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { BarrasMensuales, Indicador } from "@/components/Graficos";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { porMes, sumarPorMoneda, textoMonedas } from "@/lib/calculos";

export const metadata = { title: "Dashboard consolidado" };

export default async function DashboardGeneral() {
  const u = await usuarioActual();
  if (!u.puede("dashboard")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const [proy, saldos, flujo, unidades, docs, cobros] = await Promise.all([
    s.from("proyectos").select("id, nombre, estado"),
    s.from("saldos_tesoreria").select("moneda, saldo"),
    s.from("cashflow_real").select("proyecto_id, mes, ingresos, egresos"),
    s.from("unidades").select("proyecto_id, estado, precio_lista, moneda"),
    s.from("documentos_proveedor").select("proyecto_id, total, moneda, tipo").neq("tipo", "remito").neq("estado", "anulado"),
    s.from("cobranzas").select("proyecto_id, monto, moneda"),
  ]);
  const uds = unidades.data ?? [];
  const meses = porMes((flujo.data ?? []).map((f) => ({ mes: f.mes, ingresos: Number(f.ingresos), egresos: Number(f.egresos) }))).slice(-12);
  const stockDisponible = sumarPorMoneda(uds.filter((x) => x.estado === "disponible"), "precio_lista", "USD");
  return (
    <>
      <Encabezado etiqueta="Vista general" titulo="Dashboard consolidado" descripcion="Suma de todos los proyectos a los que tenés acceso." />
      <div className="p-8 space-y-6">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Indicador titulo="Proyectos activos" valor={(proy.data ?? []).filter((p) => p.estado === "activo").length} detalle={`${proy.data?.length ?? 0} en total`} />
          <Indicador titulo="Disponibilidades" valor={textoMonedas(sumarPorMoneda(saldos.data ?? [], "saldo"))} />
          <Indicador titulo="Unidades vendidas" valor={`${uds.filter((x) => x.estado === "vendida").length} / ${uds.length}`} />
          <Indicador titulo="Stock disponible a lista" valor={textoMonedas(stockDisponible)} />
        </div>
        <section className="tarjeta p-5">
          <h2 className="font-medium mb-4">Flujo de fondos consolidado</h2>
          <BarrasMensuales datos={meses} />
        </section>
        <div className="tarjeta overflow-x-auto">
          <table className="tabla">
            <thead><tr><th>Proyecto</th><th className="num">Facturado por proveedores</th><th className="num">Cobrado a clientes</th><th className="num">Unidades vendidas</th></tr></thead>
            <tbody>
              {(proy.data ?? []).map((p) => (
                <tr key={p.id}>
                  <td><Link href={`/p/${p.id}`} className="text-reims font-medium hover:underline">{p.nombre}</Link></td>
                  <td className="num">{textoMonedas(sumarPorMoneda((docs.data ?? []).filter((d) => d.proyecto_id === p.id).map((d) => ({ ...d, total: d.tipo === "nota_credito" ? -d.total : d.total })), "total"))}</td>
                  <td className="num">{textoMonedas(sumarPorMoneda((cobros.data ?? []).filter((d) => d.proyecto_id === p.id), "monto"))}</td>
                  <td className="num">{uds.filter((x) => x.proyecto_id === p.id && x.estado === "vendida").length} / {uds.filter((x) => x.proyecto_id === p.id).length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
