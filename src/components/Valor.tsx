import type { Campo } from "@/lib/modulos";
import { dinero, fecha, legible, numero } from "@/lib/formato";

const COLORES: Record<string, string> = {
  aprobada: "bg-emerald-50 text-emerald-800", aprobado: "bg-emerald-50 text-emerald-800", pagada: "bg-emerald-50 text-emerald-800",
  pagado: "bg-emerald-50 text-emerald-800", vendida: "bg-emerald-50 text-emerald-800", hecha: "bg-emerald-50 text-emerald-800", ganado: "bg-emerald-50 text-emerald-800",
  cerrada: "bg-slate-100 text-slate-700", vigente: "bg-reims-claro text-reims-profundo", disponible: "bg-reims-claro text-reims-profundo",
  pendiente: "bg-amber-50 text-amber-800", pendiente_aprobacion: "bg-amber-50 text-amber-800", reservada: "bg-amber-50 text-amber-800", en_curso: "bg-sky-50 text-sky-800",
  rechazada: "bg-red-50 text-red-700", rechazado: "bg-red-50 text-red-700", anulado: "bg-red-50 text-red-700", vencida: "bg-red-50 text-red-700", perdido: "bg-red-50 text-red-700",
};

export default function Valor({ campo, fila, etiquetas }: { campo: Campo; fila: Record<string, unknown>; etiquetas?: Record<string, string> }) {
  const v = fila[campo.nombre];
  if (v === null || v === undefined || v === "") return <span className="text-reims-profundo/30">—</span>;
  switch (campo.tipo) {
    case "dinero": return <>{dinero(v, String(fila.moneda ?? "ARS"))}</>;
    case "numero": return <>{numero(v)}</>;
    case "fecha": return <>{fecha(v)}</>;
    case "booleano": return <>{v ? "Sí" : "No"}</>;
    case "ref": return <>{etiquetas?.[String(v)] ?? "…"}</>;
    case "opcion":
      if (["estado", "etapa", "prioridad"].includes(campo.nombre))
        return <span className={`px-2 py-0.5 rounded-full text-[0.72rem] font-medium ${COLORES[String(v)] ?? "bg-slate-100 text-slate-700"}`}>{legible(v)}</span>;
      return <>{legible(v)}</>;
    default: {
      const s = String(v);
      if (campo.nombre === "created_at" || campo.nombre === "enviado_at") return <>{fecha(s)}</>;
      return <>{s.length > 80 ? s.slice(0, 80) + "…" : s}</>;
    }
  }
}
