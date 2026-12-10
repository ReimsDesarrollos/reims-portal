"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { buscarModulo, type Campo, type Modulo } from "@/lib/modulos";
import { usuarioActual } from "@/lib/sesion";

export type Estado = { error?: string; ok?: string } | null;

function base(m: Modulo, pid?: string) {
  return m.ambito === "proyecto" ? `/p/${pid}/${m.slug}` : `/g/${m.slug}`;
}

// Columnas con valor por defecto en la base que no aceptan vacío
const SIN_NULOS = new Set(["estado", "etapa", "prioridad", "tipo", "moneda", "medio", "sujeto", "documento"]);

function sinNulos(datos: Record<string, unknown>, todos: boolean) {
  for (const [k, v] of Object.entries(datos)) if (v === null && (todos || SIN_NULOS.has(k))) delete datos[k];
  return datos;
}

function leer(campos: Campo[], form: FormData) {
  const datos: Record<string, unknown> = {};
  for (const c of campos) {
    if (c.soloLectura) continue;
    const v = form.get(c.nombre);
    if (c.tipo === "booleano") { datos[c.nombre] = v === "on"; continue; }
    const s = v === null ? "" : String(v).trim();
    if (s === "") { datos[c.nombre] = null; continue; }
    datos[c.nombre] = c.tipo === "numero" || c.tipo === "dinero" ? Number(s.replace(",", ".")) : s;
  }
  return datos;
}

function validar(campos: Campo[], datos: Record<string, unknown>) {
  const faltan = campos.filter((c) => c.requerido && !c.soloLectura && c.tipo !== "booleano" && (datos[c.nombre] === null || datos[c.nombre] === undefined));
  return faltan.length ? `Completá: ${faltan.map((c) => c.etiqueta).join(", ")}.` : null;
}

function traducirError(msg: string) {
  if (msg.includes("row-level security")) return "No tenés permiso para hacer esto.";
  if (msg.includes("violates foreign key")) return "No se puede: hay otros registros que dependen de este.";
  if (msg.includes("duplicate key")) return "Ya existe un registro con esos datos.";
  return msg;
}

async function moduloYPermiso(ambito: Modulo["ambito"], slug: string, accion: "crear" | "editar" | "eliminar") {
  const m = buscarModulo(ambito, slug);
  if (!m) throw new Error("Módulo inexistente");
  const u = await usuarioActual();
  if (!u.puede(m.permiso, accion)) return { m, u, error: "No tenés permiso para hacer esto." };
  return { m, u, error: null };
}

export async function guardar(ambito: Modulo["ambito"], slug: string, pid: string | undefined, id: string | undefined, _: Estado, form: FormData): Promise<Estado> {
  const { m, error: sinPermiso } = await moduloYPermiso(ambito, slug, id ? "editar" : "crear");
  if (sinPermiso) return { error: sinPermiso };
  const datos = leer(m.campos, form);
  const invalido = validar(m.campos, datos);
  if (invalido) return { error: invalido };
  const supabase = await crearClienteServidor();
  let nuevoId = id;
  if (id) {
    const { error } = await supabase.from(m.tabla).update(sinNulos(datos, false)).eq("id", id);
    if (error) return { error: traducirError(error.message) };
  } else {
    if (m.ambito === "proyecto") datos.proyecto_id = pid;
    for (const [k, v] of Object.entries(m.filtroFijo ?? {})) datos[k] = v === "null" ? null : v;
    const { data, error } = await supabase.from(m.tabla).insert(sinNulos(datos, true)).select("id").single();
    if (error) return { error: traducirError(error.message) };
    nuevoId = data.id;
    if (m.tabla === "proyectos") {
      const u = await usuarioActual();
      await supabase.from("proyecto_miembros").insert({ proyecto_id: nuevoId, perfil_id: u.id });
    }
  }
  revalidatePath(base(m, pid));
  // Si tiene detalle (ítems) se queda en la ficha para cargarlos
  redirect(m.hijos?.length ? `${base(m, pid)}/${nuevoId}` : base(m, pid));
}

export async function eliminar(ambito: Modulo["ambito"], slug: string, pid: string | undefined, id: string) {
  const { m, error: sinPermiso } = await moduloYPermiso(ambito, slug, "eliminar");
  if (sinPermiso) throw new Error(sinPermiso);
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from(m.tabla).delete().eq("id", id);
  if (error) throw new Error(traducirError(error.message));
  revalidatePath(base(m, pid));
  redirect(base(m, pid));
}

async function totalizar(m: Modulo, tablaHijo: string, padreId: string) {
  const h = m.hijos?.find((x) => x.tabla === tablaHijo);
  if (!h?.totalizar) return;
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from(h.tabla).select(h.totalizar.columnaHijo).eq(h.fk, padreId);
  const total = ((data ?? []) as unknown as Record<string, number>[]).reduce((s, f) => s + Number(f[h.totalizar!.columnaHijo] ?? 0), 0);
  await supabase.from(m.tabla).update({ [h.totalizar.columnaPadre]: total }).eq("id", padreId);
}

export async function agregarHijo(ambito: Modulo["ambito"], slug: string, pid: string | undefined, padreId: string, tablaHijo: string, _: Estado, form: FormData): Promise<Estado> {
  const { m, error: sinPermiso } = await moduloYPermiso(ambito, slug, "editar");
  if (sinPermiso) return { error: sinPermiso };
  const h = m.hijos?.find((x) => x.tabla === tablaHijo);
  if (!h) return { error: "Detalle inexistente" };
  const datos = leer(h.campos, form);
  const invalido = validar(h.campos, datos);
  if (invalido) return { error: invalido };
  datos[h.fk] = padreId;
  if (tablaHijo === "cuotas_cliente") datos.proyecto_id = pid;
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from(h.tabla).insert(sinNulos(datos, true));
  if (error) return { error: traducirError(error.message) };
  await totalizar(m, h.tabla, padreId);
  revalidatePath(`${base(m, pid)}/${padreId}`);
  return { ok: "Agregado." };
}

export async function eliminarHijo(ambito: Modulo["ambito"], slug: string, pid: string | undefined, padreId: string, tablaHijo: string, hijoId: string) {
  const { m, error: sinPermiso } = await moduloYPermiso(ambito, slug, "editar");
  if (sinPermiso) throw new Error(sinPermiso);
  const supabase = await crearClienteServidor();
  await supabase.from(tablaHijo).delete().eq("id", hijoId);
  await totalizar(m, tablaHijo, padreId);
  revalidatePath(`${base(m, pid)}/${padreId}`);
}

export async function ejecutarAccion(ambito: Modulo["ambito"], slug: string, pid: string | undefined, id: string, indice: number, form: FormData) {
  const m = buscarModulo(ambito, slug);
  const a = m?.acciones?.[indice];
  if (!m || !a) throw new Error("Acción inexistente");
  const u = await usuarioActual();
  const permitido = a.permiso === "aprobar" ? u.puede("aprobaciones", "editar") : u.puede(m.permiso, "editar");
  if (!permitido) throw new Error("No tenés permiso para hacer esto.");
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from(m.tabla).update(a.set).eq("id", id);
  if (error) throw new Error(traducirError(error.message));
  if (a.permiso === "aprobar") {
    await supabase.from("aprobaciones").insert({
      proyecto_id: pid ?? null, documento: m.tabla, documento_id: id, perfil_id: u.id,
      estado: a.etiqueta === "Rechazar" ? "rechazado" : "aprobado", comentario: String(form.get("comentario") ?? "") || null,
    });
  }
  revalidatePath(`${base(m, pid)}/${id}`);
  revalidatePath(base(m, pid));
}
