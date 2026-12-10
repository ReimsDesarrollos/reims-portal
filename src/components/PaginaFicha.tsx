import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2, X } from "lucide-react";
import Encabezado from "@/components/Encabezado";
import FormEntidad from "@/components/FormEntidad";
import FormHijo from "@/components/FormHijo";
import Valor from "@/components/Valor";
import SinPermiso from "@/components/SinPermiso";
import { buscarModulo, type Modulo } from "@/lib/modulos";
import { etiquetasRef, listarHijos, obtener, opcionesRef } from "@/lib/datos";
import { usuarioActual } from "@/lib/sesion";
import { agregarHijo, eliminar, eliminarHijo, ejecutarAccion, guardar } from "@/lib/acciones";
import { dinero } from "@/lib/formato";

export default async function PaginaFicha({ ambito, slug, pid, id }: { ambito: Modulo["ambito"]; slug: string; pid?: string; id: string }) {
  const m = buscarModulo(ambito, slug);
  if (!m) notFound();
  const u = await usuarioActual();
  if (!u.puede(m.permiso)) return <SinPermiso />;
  const base = ambito === "proyecto" ? `/p/${pid}/${slug}` : `/g/${slug}`;
  const nuevo = id === "nuevo";
  const fila = nuevo ? null : await obtener(m.tabla, id);
  if (!nuevo && !fila) notFound();
  if (nuevo && !u.puede(m.permiso, "crear")) return <SinPermiso />;
  const editable = nuevo || u.puede(m.permiso, "editar");
  const opciones = await opcionesRef([...m.campos, ...(m.hijos ?? []).flatMap((h) => h.campos)], pid);
  const hijos = fila ? await Promise.all((m.hijos ?? []).map(async (h) => {
    const filas = await listarHijos(h.tabla, h.fk, fila.id);
    return { h, filas, etiquetas: await etiquetasRef(h.campos, filas) };
  })) : [];
  const acciones = (m.acciones ?? []).map((a, i) => ({ a, i })).filter(({ a }) =>
    fila && Object.entries(a.visibleSi ?? {}).every(([k, vs]) => vs.includes(String(fila[k]))) &&
    (a.permiso === "aprobar" ? u.puede("aprobaciones", "editar") : u.puede(m.permiso, "editar")));

  const femenino = /^(orden|lista|factura|razón|operación|retención|partida|tarea|unidad|venta|cobranza|cuenta|plantilla|regla)/.test(m.singular);
  const titulo = nuevo ? `${femenino ? "Nueva" : "Nuevo"} ${m.singular}` : `${m.singular[0].toUpperCase()}${m.singular.slice(1)}${fila?.numero ? ` N° ${fila.numero}` : ""}`;

  return (
    <>
      <Encabezado etiqueta={m.titulo} titulo={titulo}>
        <Link href={base} className="boton-sec"><ArrowLeft size={15} /> Volver</Link>
        {acciones.map(({ a, i }) => (
          <form key={i} action={ejecutarAccion.bind(null, ambito, slug, pid, id, i)}>
            <button className={a.etiqueta === "Rechazar" ? "boton-sec boton-peligro" : "boton"}>{a.etiqueta}</button>
          </form>
        ))}
        {!nuevo && u.puede(m.permiso, "eliminar") && (
          <form action={eliminar.bind(null, ambito, slug, pid, id)}>
            <button className="boton-sec boton-peligro" title="Eliminar"><Trash2 size={15} /> Eliminar</button>
          </form>
        )}
      </Encabezado>
      <div className="p-8 space-y-6 max-w-6xl">
        <FormEntidad campos={m.campos} valores={fila ?? undefined} opciones={opciones}
          accion={guardar.bind(null, ambito, slug, pid, nuevo ? undefined : id)} volver={base} soloLectura={!editable} />
        {nuevo && m.hijos?.length ? <p className="text-sm text-reims-profundo/60">Guardá primero; después vas a poder cargar {m.hijos.map((h) => h.titulo.toLowerCase()).join(" y ")}.</p> : null}
        {hijos.map(({ h, filas, etiquetas }) => {
          const tot = h.campos.find((c) => c.tipo === "dinero" && (c.nombre === h.totalizar?.columnaHijo || c.nombre === "monto"));
          const debeHaber = h.tabla === "asiento_lineas";
          const sDebe = filas.reduce((s, f) => s + Number(f.debe ?? 0), 0), sHaber = filas.reduce((s, f) => s + Number(f.haber ?? 0), 0);
          return (
            <section key={h.tabla} className="tarjeta">
              <h2 className="px-5 pt-4 pb-2 font-medium">{h.titulo}</h2>
              <div className="overflow-x-auto">
                <table className="tabla">
                  <thead><tr>{h.campos.map((c) => <th key={c.nombre} className={c.tipo === "dinero" || c.tipo === "numero" ? "num" : ""}>{c.etiqueta}</th>)}<th /></tr></thead>
                  <tbody>
                    {filas.map((f) => (
                      <tr key={f.id}>
                        {h.campos.map((c) => <td key={c.nombre} className={c.tipo === "dinero" || c.tipo === "numero" ? "num" : ""}><Valor campo={c} fila={{ moneda: fila?.moneda, ...f }} etiquetas={etiquetas[c.nombre]} /></td>)}
                        <td className="w-8">{editable && (
                          <form action={eliminarHijo.bind(null, ambito, slug, pid, id, h.tabla, f.id)}><button title="Quitar" className="text-reims-profundo/40 hover:text-red-700"><X size={15} /></button></form>
                        )}</td>
                      </tr>
                    ))}
                    {!filas.length && <tr><td colSpan={h.campos.length + 1} className="text-center py-6 text-reims-profundo/50">Sin registros.</td></tr>}
                  </tbody>
                  {filas.length > 0 && (tot || debeHaber) && (
                    <tfoot><tr>{h.campos.map((c) => (
                      <td key={c.nombre} className="num font-semibold">
                        {debeHaber && c.nombre === "debe" ? dinero(sDebe) : debeHaber && c.nombre === "haber" ? dinero(sHaber)
                          : c === tot ? dinero(filas.reduce((s, f) => s + Number(f[c.nombre] ?? 0), 0), String(fila?.moneda ?? "ARS")) : ""}
                      </td>
                    ))}<td /></tr></tfoot>
                  )}
                </table>
              </div>
              {debeHaber && filas.length > 0 && Math.abs(sDebe - sHaber) > 0.005 && (
                <p className="px-5 py-2 text-sm text-red-700">El asiento no balancea: diferencia de {dinero(sDebe - sHaber)}.</p>
              )}
              {editable && <FormHijo campos={h.campos} opciones={opciones} accion={agregarHijo.bind(null, ambito, slug, pid, id, h.tabla)} />}
            </section>
          );
        })}
      </div>
    </>
  );
}
