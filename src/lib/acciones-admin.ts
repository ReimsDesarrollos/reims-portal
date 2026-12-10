"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual, type Accion } from "@/lib/sesion";
import { PERMISOS } from "@/lib/modulos";

const ACCIONES: Accion[] = ["ver", "crear", "editar", "eliminar"];

export async function guardarRol(id: string | undefined, form: FormData) {
  const u = await usuarioActual();
  if (!u.puede("usuarios", id ? "editar" : "crear")) throw new Error("No tenés permiso para hacer esto.");
  const permisos: Record<string, Record<string, boolean>> = {};
  for (const p of PERMISOS) for (const a of ACCIONES) {
    // Solo se puede otorgar lo que uno mismo tiene
    if (form.get(`${p.clave}.${a}`) === "on" && u.puede(p.clave, a)) (permisos[p.clave] ??= {})[a] = true;
  }
  const datos = { nombre: String(form.get("nombre") ?? "").trim(), descripcion: String(form.get("descripcion") ?? "").trim() || null, permisos };
  if (!datos.nombre) throw new Error("El rol necesita un nombre.");
  const s = await crearClienteServidor();
  const { error } = id ? await s.from("roles").update(datos).eq("id", id) : await s.from("roles").insert(datos);
  if (error) throw new Error(error.message);
  revalidatePath("/g/roles");
  redirect("/g/roles");
}

export async function eliminarRol(id: string) {
  const u = await usuarioActual();
  if (!u.puede("usuarios", "eliminar")) throw new Error("No tenés permiso para hacer esto.");
  const s = await crearClienteServidor();
  await s.from("roles").delete().eq("id", id);
  revalidatePath("/g/roles");
  redirect("/g/roles");
}

export async function guardarUsuario(id: string, form: FormData) {
  const u = await usuarioActual();
  if (!u.puede("usuarios", "editar")) throw new Error("No tenés permiso para hacer esto.");
  const s = await crearClienteServidor();
  const cambios: Record<string, unknown> = { nombre: String(form.get("nombre") ?? "").trim(), activo: form.get("activo") === "on" };
  if (u.esAdmin && id !== u.id) cambios.es_admin = form.get("es_admin") === "on";
  await s.from("perfiles").update(cambios).eq("id", id);
  const roles = form.getAll("roles").map(String);
  const proyectos = form.getAll("proyectos").map(String);
  await s.from("perfil_roles").delete().eq("perfil_id", id);
  if (roles.length) await s.from("perfil_roles").insert(roles.map((r) => ({ perfil_id: id, rol_id: r })));
  await s.from("proyecto_miembros").delete().eq("perfil_id", id);
  if (proyectos.length) await s.from("proyecto_miembros").insert(proyectos.map((p) => ({ perfil_id: id, proyecto_id: p })));
  revalidatePath("/g/usuarios");
  redirect("/g/usuarios");
}

export async function guardarEquipo(pid: string, form: FormData) {
  const u = await usuarioActual();
  if (!u.puede("usuarios", "editar")) throw new Error("No tenés permiso para hacer esto.");
  const s = await crearClienteServidor();
  const miembros = form.getAll("miembros").map(String);
  await s.from("proyecto_miembros").delete().eq("proyecto_id", pid);
  if (miembros.length) await s.from("proyecto_miembros").insert(miembros.map((m) => ({ proyecto_id: pid, perfil_id: m })));
  revalidatePath(`/p/${pid}/equipo`);
}
