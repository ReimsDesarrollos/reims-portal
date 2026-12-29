"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export async function cambiarClave(_: unknown, form: FormData) {
  const clave = String(form.get("clave") ?? "");
  const repetida = String(form.get("repetida") ?? "");
  if (clave.length < 8) return { error: "La clave tiene que tener al menos 8 caracteres." };
  if (clave !== repetida) return { error: "Las dos claves no coinciden." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.updateUser({ password: clave });
  if (error) {
    if (error.message.includes("different from the old")) return { error: "La clave nueva tiene que ser distinta de la anterior." };
    return { error: "No pudimos guardar la clave. Probá de nuevo o pedí un link nuevo." };
  }
  const nombre = String(form.get("nombre") ?? "").trim();
  if (nombre) {
    const { data } = await supabase.auth.getUser();
    if (data.user) await supabase.from("perfiles").update({ nombre }).eq("id", data.user.id);
  }
  redirect("/");
}
