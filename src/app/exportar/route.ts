import { type NextRequest } from "next/server";
import { buscarModulo } from "@/lib/modulos";
import { etiquetasRef, listar } from "@/lib/datos";
import { usuarioActual } from "@/lib/sesion";

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const m = buscarModulo(p.get("ambito") === "general" ? "general" : "proyecto", p.get("slug") ?? "");
  if (!m) return new Response("No encontrado", { status: 404 });
  const u = await usuarioActual();
  if (!u.puede(m.permiso)) return new Response("Sin permiso", { status: 403 });
  const { filas } = await listar(m, p.get("pid") ?? undefined);
  const campos = m.campos;
  const et = await etiquetasRef(campos, filas);
  const esc = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const lineas = [campos.map((c) => esc(c.etiqueta)).join(";")];
  for (const f of filas) lineas.push(campos.map((c) => esc(c.tipo === "ref" ? et[c.nombre]?.[String(f[c.nombre])] : f[c.nombre])).join(";"));
  return new Response("﻿" + lineas.join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${m.slug}.csv"` },
  });
}
