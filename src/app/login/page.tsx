import Image from "next/image";
import FormIngreso from "./FormIngreso";
import SesionDesdeLink from "@/components/SesionDesdeLink";
import GuiaInstalacion from "@/components/GuiaInstalacion";
import { configurado } from "@/lib/sesion";

export const metadata = { title: "Ingresar" };

export default async function Login({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const { aviso } = await searchParams;
  if (!configurado()) return <GuiaInstalacion />;
  return (
    <div className="min-h-screen grid md:grid-cols-2">
      <div className="hidden md:flex flex-col justify-between bg-reims-inst text-white p-12">
        <Image src="/marca/logo-horizontal-blanco.png" alt="REIMS Desarrollos en altura" width={230} height={52} />
        <div>
          <p className="text-4xl font-extralight leading-tight">Construimos hogares y<br />grandes inversiones<br />hace 40 años.</p>
          <p className="etiqueta !text-white/70 mt-6">Rosario · Santa Fe · Desde 1985</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <Image src="/marca/logo-horizontal.png" alt="REIMS" width={170} height={38} className="md:hidden mb-8" />
          <p className="etiqueta">Portal de gestión</p>
          <h1 className="text-2xl font-light mt-1 mb-8">Ingresá a tu cuenta</h1>
          {aviso === "link-vencido" && (
            <p className="text-sm text-red-700 mb-4">El link ya se usó o venció. Pedí uno nuevo con «¿Olvidaste tu clave?» o pedíselo al administrador.</p>
          )}
          <SesionDesdeLink />
          <FormIngreso />
        </div>
      </div>
    </div>
  );
}
