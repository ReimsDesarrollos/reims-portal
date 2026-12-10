import "server-only";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { Campo, Modulo, Referencia } from "@/lib/modulos";

type Fila = Record<string, unknown> & { id: string };
// El cliente se usa con tablas dinámicas; se tipa en forma laxa a propósito.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Consulta = any;

export function aplicarFiltroFijo(q: Consulta, filtro?: Record<string, string>) {
  for (const [k, v] of Object.entries(filtro ?? {})) q = v === "null" ? q.is(k, null) : q.eq(k, v);
  return q;
}

export async function listar(m: Modulo, pid: string | undefined, busqueda?: string) {
  const supabase = await crearClienteServidor();
  let q: Consulta = supabase.from(m.tabla).select("*");
  if (m.ambito === "proyecto" && pid) {
    q = m.tabla === "rubros" || m.tabla === "items" || m.tabla === "centros_costo"
      ? q.or(`proyecto_id.eq.${pid},proyecto_id.is.null`)
      : q.eq("proyecto_id", pid);
  }
  q = aplicarFiltroFijo(q, m.filtroFijo);
  if (busqueda) {
    const textos = m.campos.filter((c) => ["texto", "email", "textoLargo"].includes(c.tipo)).map((c) => c.nombre);
    const limpio = busqueda.replace(/[,()%]/g, " ").trim();
    if (textos.length && limpio) q = q.or(textos.map((t) => `${t}.ilike.%${limpio}%`).join(","));
  }
  const orden = m.orden ?? { columna: "created_at" };
  q = q.order(orden.columna, { ascending: Boolean(orden.asc), nullsFirst: false }).limit(1000);
  const { data, error } = await q;
  return { filas: (data ?? []) as Fila[], error: error?.message as string | undefined };
}

export async function obtener(tabla: string, id: string) {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from(tabla).select("*").eq("id", id).maybeSingle();
  return data as Fila | null;
}

export async function listarHijos(tabla: string, fk: string, id: string) {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from(tabla).select("*").eq(fk, id);
  return (data ?? []) as Fila[];
}

function etiquetaDe(fila: Record<string, unknown>, r: Referencia) {
  const v = fila[r.etiqueta];
  if (r.etiqueta === "numero") return `N° ${v ?? "s/n"}${fila.tipo ? ` · ${String(fila.tipo).replaceAll("_", " ")}` : ""}${fila.total ? ` · $ ${Number(fila.total).toLocaleString("es-AR")}` : ""}`;
  return String(v ?? "(sin nombre)");
}

// Opciones para los selectores de campos de referencia
export async function opcionesRef(campos: Campo[], pid?: string) {
  const supabase = await crearClienteServidor();
  const res: Record<string, { valor: string; etiqueta: string }[]> = {};
  await Promise.all(campos.filter((c) => c.tipo === "ref" && c.ref).map(async (c) => {
    const r = c.ref!;
    let q: Consulta = supabase.from(r.tabla).select("*").limit(1000);
    if (pid && r.porProyecto === "estricto") q = q.eq("proyecto_id", pid);
    if (pid && r.porProyecto === "conPlantillas") q = q.or(`proyecto_id.eq.${pid},proyecto_id.is.null`);
    q = aplicarFiltroFijo(q, r.filtro);
    const { data } = await q;
    res[c.nombre] = ((data ?? []) as Fila[])
      .map((f) => ({ valor: f.id, etiqueta: etiquetaDe(f, r) }))
      .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es", { numeric: true }));
  }));
  return res;
}

// Traduce ids de referencias a etiquetas legibles para mostrar en tablas
export async function etiquetasRef(campos: Campo[], filas: Record<string, unknown>[]) {
  const supabase = await crearClienteServidor();
  const res: Record<string, Record<string, string>> = {};
  await Promise.all(campos.filter((c) => c.tipo === "ref" && c.ref).map(async (c) => {
    const ids = [...new Set(filas.map((f) => f[c.nombre]).filter(Boolean))] as string[];
    res[c.nombre] = {};
    if (!ids.length) return;
    const { data } = await supabase.from(c.ref!.tabla).select("*").in("id", ids);
    for (const f of (data ?? []) as Fila[]) res[c.nombre][f.id] = etiquetaDe(f, c.ref!);
  }));
  return res;
}
