import Link from "next/link";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { dinero, legible, numero } from "@/lib/formato";

export const metadata = { title: "Unidades" };

export default async function Unidades({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const u = await usuarioActual();
  if (!u.puede("comercial")) return <SinPermiso />;
  const s = await crearClienteServidor();
  let q = s.from("unidades").select("*").order("codigo");
  if (estado) q = q.eq("estado", estado);
  const [{ data: uds }, { data: proyectos }] = await Promise.all([q, s.from("proyectos").select("id, nombre")]);
  return (
    <>
      <Encabezado etiqueta="Vista general" titulo="Unidades de todos los proyectos" />
      <div className="p-8">
        <div className="flex gap-2 mb-4">
          {["", "disponible", "reservada", "vendida", "alquilada"].map((e) => <Link key={e} href={e ? `?estado=${e}` : "?"} className={(estado ?? "") === e ? "boton" : "boton-sec"}>{e ? legible(e) : "Todas"}</Link>)}
        </div>
        <div className="tarjeta overflow-x-auto">
          <table className="tabla">
            <thead><tr><th>Proyecto</th><th>Unidad</th><th>Tipo</th><th className="num">m²</th><th className="num">Precio de lista</th><th>Estado</th></tr></thead>
            <tbody>
              {(uds ?? []).map((x) => (
                <tr key={x.id}><td>{proyectos?.find((p) => p.id === x.proyecto_id)?.nombre}</td>
                  <td><Link href={`/p/${x.proyecto_id}/unidades/${x.id}`} className="text-reims font-medium hover:underline">{x.codigo}</Link></td>
                  <td>{legible(x.tipo)}</td><td className="num">{numero(x.m2_totales)}</td><td className="num">{x.precio_lista ? dinero(x.precio_lista, x.moneda) : ""}</td><td>{legible(x.estado)}</td></tr>
              ))}
              {!uds?.length && <tr><td colSpan={6} className="text-center py-10 text-reims-profundo/50">Sin unidades.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
