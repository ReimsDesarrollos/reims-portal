"use server";

import { revalidatePath } from "next/cache";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { usuarioActual } from "@/lib/sesion";
import { linkAcceso, urlSitio } from "@/lib/sitio";

export type ResultadoInvitacion = { error?: string; ok?: string; link?: string; id?: string } | null;

// Invita a una persona: crea su cuenta, le asigna rol/proyectos y le manda el mail.
// Si el mail no se puede enviar, igual devuelve un link para mandárselo por otro medio.
export async function invitarUsuario(_: ResultadoInvitacion, form: FormData): Promise<ResultadoInvitacion> {
  const u = await usuarioActual();
  if (!u.puede("usuarios", "crear")) return { error: "No tenés permiso para invitar usuarios." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const nombre = String(form.get("nombre") ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Revisá el mail." };
  const esAdmin = u.esAdmin && form.get("es_admin") === "on";
  const roles = form.getAll("roles").map(String);
  const proyectos = form.getAll("proyectos").map(String);

  const admin = crearClienteAdmin();
  const base = await urlSitio();
  const datos = { nombre: nombre || email.split("@")[0] };

  let id: string | undefined;
  let mailEnviado = false;
  const inv = await admin.auth.admin.inviteUserByEmail(email, { data: datos, redirectTo: `${base}/cuenta/clave` });
  if (!inv.error && inv.data.user) {
    id = inv.data.user.id;
    mailEnviado = true;
  } else if (inv.error && /already|registered|exists/i.test(inv.error.message)) {
    return { error: "Ese mail ya tiene cuenta. Buscalo en la lista de usuarios." };
  }

  // Link de respaldo (o principal, si el mail falló)
  let gen = await admin.auth.admin.generateLink(
    id ? { type: "recovery", email } : { type: "invite", email, options: { data: datos } },
  );
  if (gen.error && !id) {
    // Si la cuenta llegó a crearse aunque el mail falló, sirve un link de acceso
    gen = await admin.auth.admin.generateLink({ type: "recovery", email });
    if (!gen.error) mailEnviado = false;
  }
  if (gen.error || !gen.data.properties) {
    return { error: `No se pudo crear la invitación: ${gen.error?.message ?? inv.error?.message ?? "error desconocido"}` };
  }
  id ??= gen.data.user.id;
  const link = linkAcceso(base, gen.data.properties.hashed_token, gen.data.properties.verification_type === "invite" ? "invite" : "recovery");

  // Permisos: el perfil lo crea el disparador de la base al crearse la cuenta
  await admin.from("perfiles").update({ nombre: datos.nombre, es_admin: esAdmin, activo: true }).eq("id", id);
  if (roles.length) await admin.from("perfil_roles").insert(roles.map((r) => ({ perfil_id: id, rol_id: r })));
  if (proyectos.length) await admin.from("proyecto_miembros").insert(proyectos.map((p) => ({ perfil_id: id, proyecto_id: p })));

  revalidatePath("/g/usuarios");
  return {
    id,
    link,
    ok: mailEnviado
      ? `Le mandamos la invitación a ${email}. Si no le llega en unos minutos, mandale este link por WhatsApp:`
      : `La cuenta de ${email} quedó creada, pero el mail no salió. Mandale este link por WhatsApp para que elija su clave:`,
  };
}

// Link para entrar y elegir clave: sirve para invitaciones pendientes y para "se olvidó la clave".
export async function generarLinkAcceso(id: string): Promise<{ link?: string; error?: string }> {
  const u = await usuarioActual();
  if (!u.puede("usuarios", "editar")) return { error: "No tenés permiso." };
  const admin = crearClienteAdmin();
  const { data: usuario } = await admin.auth.admin.getUserById(id);
  const email = usuario.user?.email;
  if (!email) return { error: "No encontramos la cuenta." };
  const gen = await admin.auth.admin.generateLink({ type: "recovery", email });
  if (gen.error || !gen.data.properties) return { error: gen.error?.message ?? "No se pudo generar el link." };
  return { link: linkAcceso(await urlSitio(), gen.data.properties.hashed_token, "recovery") };
}
