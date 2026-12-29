import Link from "next/link";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import FormInvitar from "./FormInvitar";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";

export const metadata = { title: "Invitar usuario" };

export default async function Invitar() {
  const u = await usuarioActual();
  if (!u.puede("usuarios", "crear")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const [{ data: roles }, { data: proyectos }] = await Promise.all([
    s.from("roles").select("id, nombre, descripcion").order("nombre"),
    s.from("proyectos").select("id, nombre").order("nombre"),
  ]);
  return (
    <>
      <Encabezado etiqueta="Usuarios" titulo="Invitar usuario" descripcion="Cargá su mail y elegí qué puede ver y hacer. Le llega un mail para elegir su clave y entrar.">
        <Link href="/g/usuarios" className="boton-sec">Volver</Link>
      </Encabezado>
      <FormInvitar roles={roles ?? []} proyectos={proyectos ?? []} puedeAdmin={u.esAdmin} />
    </>
  );
}
