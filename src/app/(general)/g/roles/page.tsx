import Link from "next/link";
import { Plus } from "lucide-react";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";

export const metadata = { title: "Roles y permisos" };

export default async function Roles() {
  const u = await usuarioActual();
  if (!u.puede("usuarios")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const [{ data: roles }, { data: pr }] = await Promise.all([s.from("roles").select("*").order("nombre"), s.from("perfil_roles").select("rol_id")]);
  return (
    <>
      <Encabezado etiqueta="Configuración" titulo="Roles y permisos">
        {u.puede("usuarios", "crear") && <Link href="/g/roles/nuevo" className="boton"><Plus size={15} /> Nuevo rol</Link>}
      </Encabezado>
      <div className="p-8">
        <div className="tarjeta overflow-x-auto">
          <table className="tabla">
            <thead><tr><th>Nombre</th><th>Descripción</th><th className="num">Usuarios asignados</th></tr></thead>
            <tbody>
              {(roles ?? []).map((r) => (
                <tr key={r.id}><td><Link href={`/g/roles/${r.id}`} className="text-reims font-medium hover:underline">{r.nombre}</Link></td><td>{r.descripcion}</td>
                  <td className="num">{(pr ?? []).filter((x) => x.rol_id === r.id).length}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
