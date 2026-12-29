"use client";

import Link from "next/link";
import { useActionState } from "react";
import CopiarLink from "@/components/CopiarLink";
import { invitarUsuario } from "@/lib/acciones-invitar";

type Opcion = { id: string; nombre: string; descripcion?: string | null };

export default function FormInvitar({ roles, proyectos, puedeAdmin }: { roles: Opcion[]; proyectos: Opcion[]; puedeAdmin: boolean }) {
  const [estado, accion, enviando] = useActionState(invitarUsuario, null);
  if (estado?.ok && estado.link) {
    return (
      <div className="p-8 max-w-2xl">
        <div className="tarjeta p-6 space-y-4">
          <p className="text-sm">{estado.ok}</p>
          <CopiarLink link={estado.link} />
          <p className="text-xs text-reims-profundo/60">El link sirve una sola vez. Si vence, generá otro desde la ficha del usuario.</p>
          <div className="flex gap-2">
            <Link href="/g/usuarios" className="boton">Volver a usuarios</Link>
            <button type="button" className="boton-sec" onClick={() => window.location.reload()}>Invitar a otra persona</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <form action={accion} className="p-8 max-w-4xl space-y-6">
      <div className="tarjeta p-6 grid md:grid-cols-2 gap-4">
        <label className="text-sm">Email<input name="email" type="email" required className="campo mt-1" placeholder="persona@reims.com.ar" /></label>
        <label className="text-sm">Nombre<input name="nombre" className="campo mt-1" placeholder="Nombre y apellido" /></label>
        {puedeAdmin && (
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="es_admin" className="accent-reims" /> Administrador (acceso total)</label>
        )}
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <fieldset className="tarjeta p-5">
          <h2 className="font-medium mb-3">Roles</h2>
          {roles.map((r) => (
            <label key={r.id} className="flex gap-2 text-sm py-1.5"><input type="checkbox" name="roles" value={r.id} className="accent-reims mt-0.5" />
              <span>{r.nombre}<span className="block text-xs text-reims-profundo/55">{r.descripcion}</span></span></label>
          ))}
          <Link href="/g/roles" className="text-xs text-reims underline">Crear o editar roles y permisos</Link>
        </fieldset>
        <fieldset className="tarjeta p-5">
          <h2 className="font-medium mb-3">Proyectos a los que accede</h2>
          {proyectos.map((x) => (
            <label key={x.id} className="flex gap-2 text-sm py-1.5"><input type="checkbox" name="proyectos" value={x.id} className="accent-reims" /> {x.nombre}</label>
          ))}
          {!proyectos.length && <p className="text-sm text-reims-profundo/50">No hay proyectos.</p>}
        </fieldset>
      </div>
      {estado?.error && <p className="text-sm text-red-700">{estado.error}</p>}
      <button className="boton" disabled={enviando}>{enviando ? "Invitando…" : "Enviar invitación"}</button>
    </form>
  );
}
