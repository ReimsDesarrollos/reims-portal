import Link from "next/link";
import { notFound } from "next/navigation";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { guardarUsuario } from "@/lib/acciones-admin";
import LinkAcceso from "./LinkAcceso";

export default async function Usuario({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await usuarioActual();
  if (!u.puede("usuarios")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const [{ data: p }, { data: roles }, { data: proyectos }, { data: pr }, { data: pm }] = await Promise.all([
    s.from("perfiles").select("*").eq("id", id).maybeSingle(),
    s.from("roles").select("id, nombre, descripcion").order("nombre"),
    s.from("proyectos").select("id, nombre").order("nombre"),
    s.from("perfil_roles").select("rol_id").eq("perfil_id", id),
    s.from("proyecto_miembros").select("proyecto_id").eq("perfil_id", id),
  ]);
  if (!p) notFound();
  const misRoles = new Set((pr ?? []).map((x) => x.rol_id));
  const misProy = new Set((pm ?? []).map((x) => x.proyecto_id));
  const ed = u.puede("usuarios", "editar");
  return (
    <>
      <Encabezado etiqueta="Usuarios" titulo={p.nombre ?? p.email}><Link href="/g/usuarios" className="boton-sec">Volver</Link></Encabezado>
      <form action={guardarUsuario.bind(null, id)} className="p-8 max-w-4xl space-y-6">
        <fieldset disabled={!ed} className="tarjeta p-6 grid md:grid-cols-2 gap-4">
          <label className="text-sm">Nombre<input name="nombre" defaultValue={p.nombre ?? ""} className="campo mt-1" /></label>
          <label className="text-sm">Email<input value={p.email ?? ""} disabled className="campo mt-1" /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="activo" defaultChecked={p.activo} className="accent-reims" /> Usuario activo</label>
          {u.esAdmin && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="es_admin" defaultChecked={p.es_admin} disabled={id === u.id} className="accent-reims" /> Administrador (acceso total)</label>}
        </fieldset>
        <div className="grid md:grid-cols-2 gap-6">
          <fieldset disabled={!ed} className="tarjeta p-5">
            <h2 className="font-medium mb-3">Roles</h2>
            {(roles ?? []).map((r) => (
              <label key={r.id} className="flex gap-2 text-sm py-1.5"><input type="checkbox" name="roles" value={r.id} defaultChecked={misRoles.has(r.id)} className="accent-reims mt-0.5" />
                <span>{r.nombre}<span className="block text-xs text-reims-profundo/55">{r.descripcion}</span></span></label>
            ))}
          </fieldset>
          <fieldset disabled={!ed} className="tarjeta p-5">
            <h2 className="font-medium mb-3">Proyectos a los que accede</h2>
            {(proyectos ?? []).map((x) => (
              <label key={x.id} className="flex gap-2 text-sm py-1.5"><input type="checkbox" name="proyectos" value={x.id} defaultChecked={misProy.has(x.id)} className="accent-reims" /> {x.nombre}</label>
            ))}
            {!proyectos?.length && <p className="text-sm text-reims-profundo/50">No hay proyectos.</p>}
          </fieldset>
        </div>
        {ed && <button className="boton">Guardar</button>}
      </form>
      {ed && id !== u.id && <div className="px-8 pb-8 max-w-4xl"><LinkAcceso id={id} /></div>}
    </>
  );
}
