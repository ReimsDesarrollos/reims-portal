import type { Campo } from "@/lib/modulos";
import { legible } from "@/lib/formato";

export type Opciones = Record<string, { valor: string; etiqueta: string }[]>;

export default function Entrada({ campo, valor, opciones, compacto }: { campo: Campo; valor?: unknown; opciones?: Opciones; compacto?: boolean }) {
  const v = valor === null || valor === undefined ? "" : String(valor);
  const comunes = { name: campo.nombre, id: campo.nombre, className: "campo", required: campo.requerido && campo.tipo !== "booleano", disabled: campo.soloLectura };
  let control: React.ReactNode;
  switch (campo.tipo) {
    case "textoLargo": control = <textarea {...comunes} defaultValue={v} rows={3} />; break;
    case "numero": control = <input {...comunes} type="number" step="any" defaultValue={v} />; break;
    case "dinero": control = <input {...comunes} type="number" step="0.01" defaultValue={v} />; break;
    case "fecha": {
      // Las fechas obligatorias arrancan con el día de hoy
      const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
      control = <input {...comunes} type="date" defaultValue={v ? v.slice(0, 10) : campo.requerido && valor === undefined ? hoy : ""} />;
      break;
    }
    case "email": control = <input {...comunes} type="email" defaultValue={v} />; break;
    case "booleano":
      control = <input name={campo.nombre} id={campo.nombre} type="checkbox" defaultChecked={valor === undefined ? campo.nombre === "activo" || campo.nombre === "activa" || campo.nombre === "es_base0" || campo.nombre === "imputable" : Boolean(valor)} className="h-4 w-4 accent-reims" />;
      break;
    case "opcion":
      control = (
        <select {...comunes} defaultValue={v || (campo.requerido ? campo.opciones?.[0] : "")}>
          {!campo.requerido && <option value="">—</option>}
          {campo.opciones?.map((o) => <option key={o} value={o}>{legible(o)}</option>)}
        </select>
      );
      break;
    case "ref":
      control = (
        <select {...comunes} defaultValue={v}>
          <option value="">{campo.requerido ? "Elegí una opción" : "—"}</option>
          {opciones?.[campo.nombre]?.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
        </select>
      );
      break;
    default: control = <input {...comunes} type="text" defaultValue={v} />;
  }
  if (compacto) return <div className="min-w-[7rem]">{control}</div>;
  return (
    <label htmlFor={campo.nombre} className={`block text-[0.8rem] ${campo.tipo === "textoLargo" ? "md:col-span-2" : ""} ${campo.tipo === "booleano" ? "flex items-center gap-2 pt-6" : ""}`}>
      {campo.tipo === "booleano" ? <>{control}<span>{campo.etiqueta}</span></> : (
        <>
          <span className="block mb-1 font-medium">{campo.etiqueta}{campo.requerido && !campo.soloLectura && <span className="text-reims"> *</span>}</span>
          {control}
          {campo.ayuda && <span className="block text-[0.72rem] text-reims-profundo/55 mt-1">{campo.ayuda}</span>}
        </>
      )}
    </label>
  );
}
