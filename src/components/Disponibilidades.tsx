import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { dinero, legible } from "@/lib/formato";

export default async function Disponibilidades({ pid }: { pid?: string }) {
  const u = await usuarioActual();
  if (!u.puede("tesoreria")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const { data: saldos } = await s.from("saldos_tesoreria").select("*").order("tipo").order("nombre");
  let delProyecto: Record<string, number> = {};
  if (pid) {
    const { data } = await s.from("movimientos_tesoreria").select("cuenta_id, tipo, monto").eq("proyecto_id", pid);
    delProyecto = (data ?? []).reduce((a, m) => ({ ...a, [m.cuenta_id]: (a[m.cuenta_id] ?? 0) + (m.tipo === "ingreso" ? Number(m.monto) : -Number(m.monto)) }), {} as Record<string, number>);
  }
  const totales = (saldos ?? []).reduce((a, c) => ({ ...a, [c.moneda]: (a[c.moneda] ?? 0) + Number(c.saldo) }), {} as Record<string, number>);
  return (
    <>
      <Encabezado etiqueta="Tesorería" titulo="Disponibilidades" descripcion="Saldo de cada caja, banco y tarjeta (saldo inicial más movimientos)." />
      <div className="p-8 space-y-6">
        <div className="flex gap-4">
          {Object.entries(totales).map(([m, v]) => (
            <div key={m} className="tarjeta p-5 min-w-56"><p className="etiqueta">Total {m}</p><p className="text-2xl font-light mt-2">{dinero(v, m)}</p></div>
          ))}
        </div>
        <div className="tarjeta overflow-x-auto">
          <table className="tabla">
            <thead><tr><th>Cuenta</th><th>Tipo</th><th>Moneda</th>{pid && <th className="num">Neto del proyecto</th>}<th className="num">Saldo total</th></tr></thead>
            <tbody>
              {(saldos ?? []).map((c) => (
                <tr key={c.cuenta_id}><td>{c.nombre}</td><td>{legible(c.tipo)}</td><td>{c.moneda}</td>
                  {pid && <td className="num">{dinero(delProyecto[c.cuenta_id] ?? 0, c.moneda)}</td>}
                  <td className={`num font-medium ${Number(c.saldo) < 0 ? "text-red-700" : ""}`}>{dinero(c.saldo, c.moneda)}</td></tr>
              ))}
              {!saldos?.length && <tr><td colSpan={5} className="text-center py-10 text-reims-profundo/50">Cargá tus cajas y bancos en Configuración → Cajas, bancos y tarjetas.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
