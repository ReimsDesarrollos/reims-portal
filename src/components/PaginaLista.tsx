import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, Download, Search } from "lucide-react";
import Encabezado from "@/components/Encabezado";
import Valor from "@/components/Valor";
import SinPermiso from "@/components/SinPermiso";
import { buscarModulo, type Modulo } from "@/lib/modulos";
import { etiquetasRef, listar } from "@/lib/datos";
import { usuarioActual } from "@/lib/sesion";
import { dinero } from "@/lib/formato";

export default async function PaginaLista({ ambito, slug, pid, q }: { ambito: Modulo["ambito"]; slug: string; pid?: string; q?: string }) {
  const m = buscarModulo(ambito, slug);
  if (!m) notFound();
  const u = await usuarioActual();
  if (!u.puede(m.permiso)) return <SinPermiso />;
  const base = ambito === "proyecto" ? `/p/${pid}/${slug}` : `/g/${slug}`;
  const { filas, error } = await listar(m, pid, q);
  const columnas = m.columnas.map((n) => m.campos.find((c) => c.nombre === n) ?? { nombre: n, etiqueta: n === "created_at" ? "Fecha" : n, tipo: "texto" as const });
  const etiquetas = await etiquetasRef(columnas, filas);
  const totalCol = columnas.find((c) => c.tipo === "dinero" && ["total", "monto", "precio_total"].includes(c.nombre));
  const monedas = new Set(filas.map((f) => String(f.moneda ?? "ARS")));
  const exportar = `/exportar?ambito=${ambito}&slug=${slug}${pid ? `&pid=${pid}` : ""}`;

  return (
    <>
      <Encabezado etiqueta={ambito === "proyecto" ? "Proyecto" : "Vista general"} titulo={m.titulo} descripcion={m.descripcion}>
        <a href={exportar} className="boton-sec"><Download size={15} /> CSV</a>
        {u.puede(m.permiso, "crear") && <Link href={`${base}/nuevo`} className="boton"><Plus size={15} /> Nuevo</Link>}
      </Encabezado>
      <div className="p-8">
        <form className="mb-4 flex items-center gap-2 max-w-sm">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-2.5 top-2.5 text-reims-profundo/40" />
            <input name="q" defaultValue={q} placeholder="Buscar…" className="campo !pl-8" />
          </div>
        </form>
        {error && <p className="text-sm text-red-700 mb-4">{error}</p>}
        <div className="tarjeta overflow-x-auto">
          <table className="tabla">
            <thead><tr>{columnas.map((c) => <th key={c.nombre} className={c.tipo === "dinero" || c.tipo === "numero" ? "num" : ""}>{c.etiqueta}</th>)}</tr></thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.id}>
                  {columnas.map((c, i) => (
                    <td key={c.nombre} className={c.tipo === "dinero" || c.tipo === "numero" ? "num" : ""}>
                      {i === 0 ? <Link href={`${base}/${f.id}`} className="text-reims font-medium hover:underline"><Valor campo={c} fila={f} etiquetas={etiquetas[c.nombre]} /></Link>
                        : <Valor campo={c} fila={f} etiquetas={etiquetas[c.nombre]} />}
                    </td>
                  ))}
                </tr>
              ))}
              {!filas.length && (
                <tr><td colSpan={columnas.length} className="text-center py-12 text-reims-profundo/50">
                  {q ? "No hay resultados para esa búsqueda." : `Todavía no hay ${m.titulo.toLowerCase()}.`}
                </td></tr>
              )}
            </tbody>
            {totalCol && filas.length > 0 && monedas.size === 1 && (
              <tfoot><tr>{columnas.map((c) => (
                <td key={c.nombre} className="num font-semibold border-t border-linea">
                  {c === totalCol ? dinero(filas.reduce((s, f) => s + Number(f[c.nombre] ?? 0), 0), [...monedas][0]) : ""}
                </td>
              ))}</tr></tfoot>
            )}
          </table>
        </div>
        <p className="text-xs text-reims-profundo/50 mt-2">{filas.length} {filas.length === 1 ? "registro" : "registros"}</p>
      </div>
    </>
  );
}
