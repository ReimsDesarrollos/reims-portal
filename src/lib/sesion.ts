import { cache } from "react";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Accion = "ver" | "crear" | "editar" | "eliminar";
export type Permisos = Record<string, Partial<Record<Accion, boolean>>>;

export const configurado = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

// Datos del usuario actual y sus permisos combinados (se cachea por request)
export const usuarioActual = cache(async () => {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const { data: perfil } = await supabase.from("perfiles").select("*").eq("id", data.user.id).maybeSingle();
  const { data: roles } = await supabase.from("perfil_roles").select("roles(nombre, permisos)").eq("perfil_id", data.user.id);
  const permisos: Permisos = {};
  for (const fila of (roles ?? []) as unknown as { roles: { permisos: Permisos } | null }[]) {
    for (const [modulo, acciones] of Object.entries(fila.roles?.permisos ?? {})) {
      permisos[modulo] ??= {};
      for (const [accion, valor] of Object.entries(acciones)) if (valor) permisos[modulo][accion as Accion] = true;
    }
  }
  const esAdmin = Boolean(perfil?.es_admin);
  return {
    id: data.user.id,
    email: data.user.email ?? "",
    nombre: (perfil?.nombre as string) ?? data.user.email ?? "",
    esAdmin,
    puede: (modulo: string, accion: Accion = "ver") => esAdmin || Boolean(permisos[modulo]?.[accion]),
  };
});
