"use client";

import { useActionState } from "react";
import Link from "next/link";
import Entrada, { type Opciones } from "@/components/Entrada";
import type { Campo } from "@/lib/modulos";
import type { Estado } from "@/lib/acciones";

type Props = {
  campos: Campo[];
  valores?: Record<string, unknown>;
  opciones: Opciones;
  accion: (estado: Estado, form: FormData) => Promise<Estado>;
  volver: string;
  soloLectura?: boolean;
};

export default function FormEntidad({ campos, valores, opciones, accion, volver, soloLectura }: Props) {
  const [estado, enviar, enviando] = useActionState(accion, null);
  const visibles = campos.filter((c) => !c.soloLectura || valores);
  return (
    <form action={enviar} className="tarjeta p-6">
      <fieldset disabled={soloLectura} className="grid md:grid-cols-2 gap-x-6 gap-y-4">
        {visibles.map((c) => <Entrada key={c.nombre} campo={c} valor={valores?.[c.nombre]} opciones={opciones} />)}
      </fieldset>
      {estado?.error && <p className="text-sm text-red-700 mt-4">{estado.error}</p>}
      {!soloLectura && (
        <div className="flex gap-2 mt-6">
          <button className="boton" disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button>
          <Link href={volver} className="boton-sec">Cancelar</Link>
        </div>
      )}
    </form>
  );
}
