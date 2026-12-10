import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { numero } from "@/lib/formato";

export const metadata = { title: "Existencias" };

export default async function Existencias({ params }: { params: Promise<{ pid: string }> }) {
  const { pid } = await params;
  const u = await usuarioActual();
  if (!u.puede("stock")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const { data: alm } = await s.from("almacenes").select("id, nombre").eq("proyecto_id", pid);
  const ids = (alm ?? []).map((a) => a.id);
  const { data: ex } = ids.length ? await s.from("stock_existencias").select("*").in("almacen_id", ids) : { data: [] };
  const itemIds = [...new Set((ex ?? []).map((e) => e.item_id))];
  const { data: items } = itemIds.length ? await s.from("items").select("id, nombre, unidad").in("id", itemIds) : { data: [] };
  return (
    <>
      <Encabezado etiqueta="Stock" titulo="Existencias por almacén" />
      <div className="p-8">
        <div className="tarjeta overflow-x-auto">
          <table className="tabla">
            <thead><tr><th>Almacén</th><th>Ítem</th><th className="num">Cantidad</th><th>Unidad</th></tr></thead>
            <tbody>
              {(ex ?? []).map((e, i) => {
                const it = items?.find((x) => x.id === e.item_id);
                return <tr key={i}><td>{alm?.find((a) => a.id === e.almacen_id)?.nombre}</td><td>{it?.nombre}</td><td className={`num ${Number(e.cantidad) < 0 ? "text-red-700" : ""}`}>{numero(e.cantidad)}</td><td>{it?.unidad}</td></tr>;
              })}
              {!ex?.length && <tr><td colSpan={4} className="text-center py-10 text-reims-profundo/50">Sin movimientos de stock.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
