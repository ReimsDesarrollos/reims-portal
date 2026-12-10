import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { dinero, fecha } from "@/lib/formato";

export const metadata = { title: "Reporte de cobranzas" };

export default async function Reporte({ params }: { params: Promise<{ pid: string }> }) {
  const { pid } = await params;
  const u = await usuarioActual();
  if (!u.puede("clientes")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const { data: cuotas } = await s.from("cuotas_cliente").select("*, ventas(cliente_id, unidad_id)").eq("proyecto_id", pid).order("vencimiento");
  const { data: cobros } = await s.from("cobranzas").select("cuota_id, monto").eq("proyecto_id", pid);
  const { data: clientes } = await s.from("clientes").select("id, nombre");
  const hoy = new Date().toISOString().slice(0, 10);
  const filas = (cuotas ?? []).map((c) => {
    const cobrado = (cobros ?? []).filter((x) => x.cuota_id === c.id).reduce((a, x) => a + Number(x.monto), 0);
    const total = Number(c.monto) + Number(c.ajuste) - Number(c.bonificacion);
    const v = c.ventas as unknown as { cliente_id: string } | null;
    return { ...c, cliente: clientes?.find((x) => x.id === v?.cliente_id)?.nombre ?? "—", total, cobrado, saldo: total - cobrado, vencida: c.vencimiento < hoy && total - cobrado > 0.005 };
  });
  const sum = (k: "total" | "cobrado" | "saldo", f = filas) => f.reduce((a, x) => a + x[k], 0);
  const vencidas = filas.filter((f) => f.vencida);
  return (
    <>
      <Encabezado etiqueta="Clientes" titulo="Reporte de cobranzas" descripcion="Estado de las cuotas: emitido, cobrado, saldo y mora." />
      <div className="p-8 space-y-6">
        <div className="grid sm:grid-cols-4 gap-4">
          {[["Total en cuotas", sum("total")], ["Cobrado", sum("cobrado")], ["Saldo a cobrar", sum("saldo")], ["En mora", sum("saldo", vencidas)]].map(([t, v]) => (
            <div key={t as string} className="tarjeta p-5"><p className="etiqueta">{t}</p><p className="text-xl font-light mt-2">{dinero(v, "USD")}</p></div>
          ))}
        </div>
        <div className="tarjeta overflow-x-auto">
          <table className="tabla">
            <thead><tr><th>Vencimiento</th><th>Cliente</th><th className="num">Cuota</th><th className="num">Total</th><th className="num">Cobrado</th><th className="num">Saldo</th><th>Estado</th></tr></thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.id}><td>{fecha(f.vencimiento)}</td><td>{f.cliente}</td><td className="num">{f.numero}</td>
                  <td className="num">{dinero(f.total, f.moneda)}</td><td className="num">{dinero(f.cobrado, f.moneda)}</td><td className="num">{dinero(f.saldo, f.moneda)}</td>
                  <td>{f.saldo <= 0.005 ? <span className="text-emerald-700">Pagada</span> : f.vencida ? <span className="text-red-700">Vencida</span> : "Pendiente"}</td></tr>
              ))}
              {!filas.length && <tr><td colSpan={7} className="text-center py-10 text-reims-profundo/50">No hay cuotas cargadas.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-reims-profundo/55">Los totales de las tarjetas suman todas las monedas; si mezclás pesos y dólares, mirá el detalle por fila.</p>
      </div>
    </>
  );
}
