import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { guardarEquipo } from "@/lib/acciones-admin";

export const metadata = { title: "Equipo del proyecto" };

export default async function Equipo({ params }: { params: Promise<{ pid: string }> }) {
  const { pid } = await params;
  const u = await usuarioActual();
  if (!u.puede("usuarios")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const [{ data: perfiles }, { data: miembros }] = await Promise.all([
    s.from("perfiles").select("id, nombre, email, es_admin").order("nombre"),
    s.from("proyecto_miembros").select("perfil_id").eq("proyecto_id", pid),
  ]);
  const set = new Set((miembros ?? []).map((m) => m.perfil_id));
  return (
    <>
      <Encabezado etiqueta="Configuración" titulo="Equipo del proyecto" descripcion="Quiénes pueden ver y operar este proyecto. Los administradores ven todos los proyectos." />
      <form action={guardarEquipo.bind(null, pid)} className="p-8 max-w-2xl">
        <div className="tarjeta divide-y divide-linea">
          {(perfiles ?? []).map((p) => (
            <label key={p.id} className="flex items-center gap-3 px-5 py-3 text-sm">
              <input type="checkbox" name="miembros" value={p.id} defaultChecked={set.has(p.id)} disabled={!u.puede("usuarios", "editar")} className="h-4 w-4 accent-reims" />
              <span className="flex-1">{p.nombre} <span className="text-reims-profundo/55">· {p.email}</span></span>
              {p.es_admin && <span className="etiqueta">Admin</span>}
            </label>
          ))}
        </div>
        {u.puede("usuarios", "editar") && <button className="boton mt-4">Guardar equipo</button>}
      </form>
    </>
  );
}
