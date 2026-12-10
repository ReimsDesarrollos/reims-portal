"use client";

import { useActionState, useRef, useEffect } from "react";
import Entrada, { type Opciones } from "@/components/Entrada";
import type { Campo } from "@/lib/modulos";
import type { Estado } from "@/lib/acciones";

export default function FormHijo({ campos, opciones, accion }: { campos: Campo[]; opciones: Opciones; accion: (e: Estado, f: FormData) => Promise<Estado> }) {
  const [estado, enviar, enviando] = useActionState(accion, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (estado?.ok) ref.current?.reset(); }, [estado]);
  const editables = campos.filter((c) => !c.soloLectura);
  return (
    <form ref={ref} action={enviar} className="flex flex-wrap items-end gap-2 p-3 bg-niebla rounded-b-lg border-t border-linea">
      {editables.map((c) => (
        <div key={c.nombre} className={c.tipo === "texto" ? "flex-1 min-w-[10rem]" : ""}>
          <span className="block text-[0.7rem] mb-1 font-medium">{c.etiqueta}{c.requerido && <span className="text-reims"> *</span>}</span>
          <Entrada campo={c} opciones={opciones} compacto />
        </div>
      ))}
      <button className="boton" disabled={enviando}>Agregar</button>
      {estado?.error && <p className="w-full text-sm text-red-700">{estado.error}</p>}
    </form>
  );
}
