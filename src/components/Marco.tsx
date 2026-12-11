import { Suspense } from "react";
import { notFound } from "next/navigation";
import BarraLateral from "@/components/BarraLateral";
import { crearClienteServidor } from "@/lib/supabase/server";
import { configurado, usuarioActual } from "@/lib/sesion";
import { menuGeneral, menuProyecto, type Grupo } from "@/lib/navegacion";
import GuiaInstalacion from "@/components/GuiaInstalacion";

export default async function Marco({ pid, children }: { pid?: string; children: React.ReactNode }) {
  if (!configurado()) return <GuiaInstalacion />;
  const supabase = await crearClienteServidor();
  const [u, { data: proyectos }] = await Promise.all([
    usuarioActual(),
    supabase.from("proyectos").select("id, nombre").order("nombre"),
  ]);
  const filtrar = (grupos: Grupo[]) =>
    grupos.map((g) => ({ ...g, enlaces: g.enlaces.filter((e) => u.puede(e.permiso)) })).filter((g) => g.enlaces.length);

  let proyecto: { id: string; nombre: string; grupos: Grupo[] } | undefined;
  if (pid) {
    const p = proyectos?.find((x) => x.id === pid);
    if (!p) notFound();
    proyecto = { id: p.id, nombre: p.nombre, grupos: filtrar(menuProyecto(pid)) };
  }
  return (
    <div className="flex min-h-screen">
      <Suspense>
        <BarraLateral general={filtrar(menuGeneral)} proyecto={proyecto} usuario={u.nombre} proyectos={proyectos ?? []} />
      </Suspense>
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
