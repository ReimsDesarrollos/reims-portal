"use client";

import { useState, useTransition } from "react";
import CopiarLink from "@/components/CopiarLink";
import { generarLinkAcceso } from "@/lib/acciones-invitar";

// Para invitaciones que no llegaron o cuando la persona se olvidó la clave.
export default function LinkAcceso({ id }: { id: string }) {
  const [res, setRes] = useState<{ link?: string; error?: string } | null>(null);
  const [pendiente, empezar] = useTransition();
  return (
    <div className="tarjeta p-5 space-y-3">
      <h2 className="font-medium">Link para entrar y elegir clave</h2>
      <p className="text-sm text-reims-profundo/70">Si no le llegó la invitación o se olvidó la clave, generá un link y mandáselo por WhatsApp. Sirve una sola vez.</p>
      {res?.link ? <CopiarLink link={res.link} /> : (
        <button type="button" className="boton-sec" disabled={pendiente} onClick={() => empezar(async () => setRes(await generarLinkAcceso(id)))}>
          {pendiente ? "Generando…" : "Generar link"}
        </button>
      )}
      {res?.error && <p className="text-sm text-red-700">{res.error}</p>}
    </div>
  );
}
