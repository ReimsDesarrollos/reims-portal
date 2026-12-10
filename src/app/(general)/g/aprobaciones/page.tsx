import Link from "next/link";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { dinero, fecha } from "@/lib/formato";

export const metadata = { title: "Aprobaciones pendientes" };

const DOCS = [
  { tabla: "ordenes_compra", slug: "ordenes-de-compra", titulo: "Orden de compra", estado: "pendiente_aprobacion", monto: "total" },
  { tabla: "ordenes_pago", slug: "ordenes-de-pago", titulo: "Orden de pago", estado: "pendiente_aprobacion", monto: "total" },
  { tabla: "certificados_avance", slug: "certificados-de-avance", titulo: "Certificado de avance", estado: "pendiente_aprobacion", monto: "monto" },
  { tabla: "ordenes_pedido", slug: "ordenes-de-pedido", titulo: "Orden de pedido", estado: "pendiente", monto: null },
];

export default async function Aprobaciones() {
  const u = await usuarioActual();
  if (!u.puede("aprobaciones")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const { data: proyectos } = await s.from("proyectos").select("id, nombre");
  const resultados = await Promise.all(DOCS.map(async (d) => {
    const { data } = await s.from(d.tabla).select("*").eq("estado", d.estado).order("created_at");
    return (data ?? []).map((f) => ({ ...d, fila: f }));
  }));
  const pendientes = resultados.flat();
  const { data: historial } = await s.from("aprobaciones").select("*, perfiles(nombre)").order("created_at", { ascending: false }).limit(15);
  return (
    <>
      <Encabezado etiqueta="Vista general" titulo="Aprobaciones pendientes" descripcion="Documentos de todos tus proyectos que esperan aprobación. Abrí cada uno para aprobarlo o rechazarlo." />
      <div className="p-8 space-y-8">
        <div className="tarjeta overflow-x-auto">
          <table className="tabla">
            <thead><tr><th>Documento</th><th>Proyecto</th><th>Fecha</th><th className="num">Monto</th></tr></thead>
            <tbody>
              {pendientes.map((p) => (
                <tr key={p.fila.id}>
                  <td><Link href={`/p/${p.fila.proyecto_id}/${p.slug}/${p.fila.id}`} className="text-reims font-medium hover:underline">{p.titulo}{p.fila.numero ? ` N° ${p.fila.numero}` : ""}</Link></td>
                  <td>{proyectos?.find((x) => x.id === p.fila.proyecto_id)?.nombre}</td>
                  <td>{fecha(p.fila.fecha ?? p.fila.periodo)}</td>
                  <td className="num">{p.monto ? dinero(p.fila[p.monto], p.fila.moneda) : ""}</td>
                </tr>
              ))}
              {!pendientes.length && <tr><td colSpan={4} className="text-center py-10 text-reims-profundo/50">No hay nada pendiente de aprobación.</td></tr>}
            </tbody>
          </table>
        </div>
        <section>
          <h2 className="font-medium mb-3">Últimas decisiones</h2>
          <div className="tarjeta overflow-x-auto">
            <table className="tabla">
              <thead><tr><th>Fecha</th><th>Documento</th><th>Decisión</th><th>Por</th></tr></thead>
              <tbody>
                {(historial ?? []).map((h) => (
                  <tr key={h.id}><td>{fecha(h.created_at)}</td><td>{DOCS.find((d) => d.tabla === h.documento)?.titulo ?? h.documento}</td>
                    <td className={h.estado === "rechazado" ? "text-red-700" : "text-emerald-700"}>{h.estado}</td>
                    <td>{(h.perfiles as unknown as { nombre: string } | null)?.nombre}</td></tr>
                ))}
                {!historial?.length && <tr><td colSpan={4} className="text-center py-6 text-reims-profundo/50">Sin historial.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
