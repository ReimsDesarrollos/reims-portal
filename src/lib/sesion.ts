import { cache } from "react";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Accion = "ver" | "crear" | "editar" | "eliminar";
export type Permisos = Record<string, Partial<Record<Accion, boolean>>>;

export const configurado = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

// Datos del usuario actual y sus permisos combinados (se cachea por request)
export const usuarioActual = cache(async () => {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");
  const uid = claims.sub;
  const [{ data: perfil }, { data: roles }] = await Promise.all([
    supabase.from("perfiles").select("*").eq("id", uid).maybeSingle(),
    supabase.from("perfil_roles").select("roles(nombre, permisos)").eq("perfil_id", uid),
  ]);
  const permisos: Permisos = {};
  for (const fila of (roles ?? []) as unknown as { roles: { permisos: Permisos } | null }[]) {
    for (const [modulo, acciones] of Object.entries(fila.roles?.permisos ?? {})) {
      permisos[modulo] ??= {};
      for (const [accion, valor] of Object.entries(acciones)) if (valor) permisos[modulo][accion as Accion] = true;
    }
  }
  const esAdmin = Boolean(perfil?.es_admin);
  return {
    id: uid,
    email: (claims.email as string) ?? "",
    nombre: (perfil?.nombre as string) ?? (claims.email as string) ?? "",
    esAdmin,
    puede: (modulo: string, accion: Accion = "ver") => esAdmin || Boolean(permisos[modulo]?.[accion]),
  };
});
