import Image from "next/image";
import Link from "next/link";
import FormClave from "./FormClave";
import { usuarioActual } from "@/lib/sesion";

export const metadata = { title: "Elegir clave" };

export default async function ElegirClave({ searchParams }: { searchParams: Promise<{ bienvenida?: string }> }) {
  const { bienvenida } = await searchParams;
  const u = await usuarioActual();
  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="w-full max-w-sm">
        <Image src="/marca/logo-horizontal.png" alt="REIMS" width={170} height={38} className="mb-8" />
        <p className="etiqueta">{bienvenida ? "Te damos la bienvenida" : "Tu cuenta"}</p>
        <h1 className="text-2xl font-light mt-1 mb-2">{bienvenida ? "Elegí tu clave" : "Cambiar mi clave"}</h1>
        <p className="text-sm text-reims-profundo/70 mb-6">{u.email}</p>
        <FormClave nombre={u.nombre === u.email ? "" : u.nombre} pedirNombre={Boolean(bienvenida)} />
        {!bienvenida && <Link href="/" className="block text-xs text-reims underline mt-4">Volver al portal</Link>}
      </div>
    </div>
  );
}
