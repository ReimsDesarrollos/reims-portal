import "server-only";
import { headers } from "next/headers";

// Dirección pública del portal, para armar links de invitación y de recuperación de clave.
export async function urlSitio() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export function linkAcceso(base: string, tokenHash: string, tipo: "invite" | "recovery") {
  return `${base}/auth/confirmar?token_hash=${encodeURIComponent(tokenHash)}&type=${tipo}`;
}
