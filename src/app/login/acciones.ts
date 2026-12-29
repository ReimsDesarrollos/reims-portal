"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export async function ingresar(_: unknown, form: FormData) {
  const supabase = await crearClienteServidor();
  const modo = form.get("modo");
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (modo === "olvido") {
    const { urlSitio } = await import("@/lib/sitio");
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await urlSitio()}/auth/confirmar` });
    // Mismo mensaje exista o no la cuenta, para no revelar qué mails están registrados.
    return { ok: "Si ese mail tiene cuenta, te mandamos un link para elegir una clave nueva. Revisá también el correo no deseado." };
  }
  if (modo === "registro") {
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { nombre: String(form.get("nombre") ?? "") } } });
    if (error) return { error: traducir(error.message) };
    const { data } = await supabase.auth.getSession();
    if (!data.session) return { ok: "Te enviamos un email para confirmar la cuenta. Después podés ingresar." };
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: traducir(error.message) };
  }
  redirect("/");
}

function traducir(m: string) {
  if (m.includes("Invalid login")) return "Email o contraseña incorrectos.";
  if (m.includes("already registered")) return "Ese email ya tiene una cuenta.";
  if (m.includes("Password should")) return "La contraseña debe tener al menos 6 caracteres.";
  return m;
}
