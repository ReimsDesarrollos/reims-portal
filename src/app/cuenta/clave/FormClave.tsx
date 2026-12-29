"use client";

import { useActionState } from "react";
import { cambiarClave } from "./acciones";

export default function FormClave({ nombre, pedirNombre }: { nombre: string; pedirNombre: boolean }) {
  const [estado, accion, enviando] = useActionState(cambiarClave, null);
  return (
    <form action={accion} className="space-y-4">
      {pedirNombre && (
        <label className="block text-sm">Tu nombre<input name="nombre" defaultValue={nombre} required className="campo mt-1" /></label>
      )}
      <label className="block text-sm">Clave nueva<input name="clave" type="password" required minLength={8} autoComplete="new-password" className="campo mt-1" /></label>
      <label className="block text-sm">Repetí la clave<input name="repetida" type="password" required minLength={8} autoComplete="new-password" className="campo mt-1" /></label>
      {estado?.error && <p className="text-sm text-red-700">{estado.error}</p>}
      <button className="boton w-full justify-center" disabled={enviando}>Guardar clave</button>
    </form>
  );
}
