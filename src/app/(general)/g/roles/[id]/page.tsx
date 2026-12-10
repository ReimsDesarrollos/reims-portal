import Link from "next/link";
import { notFound } from "next/navigation";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { PERMISOS } from "@/lib/modulos";
import { eliminarRol, guardarRol } from "@/lib/acciones-admin";

const ACC = ["ver", "crear", "editar", "eliminar"] as const;

export default async function Rol({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ plantilla?: string }> }) {
  const { id } = await params;
  const { plantilla } = await searchParams;
  const u = await usuarioActual();
  if (!u.puede("usuarios")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const nuevo = id === "nuevo";
  const { data: roles } = await s.from("roles").select("id, nombre, descripcion, permisos").order("nombre");
  const rol = nuevo ? roles?.find((r) => r.id === plantilla) : roles?.find((r) => r.id === id);
  if (!nuevo && !rol) notFound();
  const permisos = (rol?.permisos ?? {}) as Record<string, Record<string, boolean>>;
  const ed = u.puede("usuarios", nuevo ? "crear" : "editar");
  return (
    <>
      <Encabezado etiqueta="Roles y permisos" titulo={nuevo ? "Nuevo rol" : rol!.nombre}>
        <Link href="/g/roles" className="boton-sec">Volver</Link>
        {!nuevo && u.puede("usuarios", "eliminar") && <form action={eliminarRol.bind(null, id)}><button className="boton-sec boton-peligro">Eliminar</button></form>}
      </Encabezado>
      <div className="p-8 max-w-5xl space-y-4">
        {nuevo && (
          <form className="flex items-end gap-2 text-sm">
            <label>Empezar desde una plantilla
              <select name="plantilla" defaultValue={plantilla} className="campo mt-1 min-w-60">
                <option value="">Desde cero</option>
                {(roles ?? []).map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
            </label>
            <button className="boton-sec">Cargar</button>
          </form>
        )}
        <form action={guardarRol.bind(null, nuevo ? undefined : id)} className="space-y-4">
          <fieldset disabled={!ed} className="tarjeta p-6 grid md:grid-cols-2 gap-4">
            <label className="text-sm">Nombre *<input name="nombre" required defaultValue={nuevo ? "" : rol?.nombre} className="campo mt-1" /></label>
            <label className="text-sm">Descripción<input name="descripcion" defaultValue={rol?.descripcion ?? ""} className="campo mt-1" /></label>
          </fieldset>
          <fieldset disabled={!ed} className="tarjeta overflow-x-auto">
            <table className="tabla">
              <thead><tr><th>Módulo</th>{ACC.map((a) => <th key={a} className="text-center">{a}</th>)}</tr></thead>
              <tbody>
                {PERMISOS.map((p) => (
                  <tr key={p.clave}>
                    <td><b className="font-medium">{p.titulo}</b><span className="block text-xs text-reims-profundo/55">{p.descripcion}</span></td>
                    {ACC.map((a) => (
                      <td key={a} className="text-center">
                        <input type="checkbox" name={`${p.clave}.${a}`} defaultChecked={Boolean(permisos[p.clave]?.[a])} disabled={!u.puede(p.clave, a)} className="h-4 w-4 accent-reims" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </fieldset>
          <p className="text-xs text-reims-profundo/55">Solo podés otorgar los permisos que vos mismo tenés. En Aprobaciones, «editar» habilita aprobar y rechazar documentos.</p>
          {ed && <button className="boton">Guardar rol</button>}
        </form>
      </div>
    </>
  );
}
