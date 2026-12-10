"use client";

import { useActionState, useState } from "react";
import { ingresar } from "./acciones";

export default function FormIngreso() {
  const [modo, setModo] = useState<"ingreso" | "registro">("ingreso");
  const [estado, accion, enviando] = useActionState(ingresar, null);
  return (
    <form action={accion} className="space-y-4">
      <input type="hidden" name="modo" value={modo} />
      {modo === "registro" && (
        <label className="block text-sm">Nombre<input name="nombre" required className="campo mt-1" /></label>
      )}
      <label className="block text-sm">Email<input name="email" type="email" required className="campo mt-1" /></label>
      <label className="block text-sm">Contraseña<input name="password" type="password" required minLength={6} className="campo mt-1" /></label>
      {estado?.error && <p className="text-sm text-red-700">{estado.error}</p>}
      {estado?.ok && <p className="text-sm text-reims">{estado.ok}</p>}
      <button className="boton w-full justify-center" disabled={enviando}>{modo === "ingreso" ? "Ingresar" : "Crear cuenta"}</button>
      <button type="button" className="text-xs text-reims underline" onClick={() => setModo(modo === "ingreso" ? "registro" : "ingreso")}>
        {modo === "ingreso" ? "¿No tenés cuenta? Creala" : "Ya tengo cuenta"}
      </button>
    </form>
  );
}
