import Link from "next/link";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";

export const metadata = { title: "Usuarios" };

export default async function Usuarios() {
  const u = await usuarioActual();
  if (!u.puede("usuarios")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const [{ data: perfiles }, { data: pr }, { data: roles }] = await Promise.all([
    s.from("perfiles").select("*").order("nombre"),
    s.from("perfil_roles").select("*"),
    s.from("roles").select("id, nombre"),
  ]);
  return (
    <>
      <Encabezado etiqueta="Configuración" titulo="Usuarios" descripcion="Para sumar a alguien, pedile que cree su cuenta desde la pantalla de ingreso; después aparece acá y le asignás roles y proyectos." />
      <div className="p-8">
        <div className="tarjeta overflow-x-auto">
          <table className="tabla">
            <thead><tr><th>Nombre</th><th>Email</th><th>Roles</th><th>Estado</th></tr></thead>
            <tbody>
              {(perfiles ?? []).map((p) => (
                <tr key={p.id}>
                  <td><Link href={`/g/usuarios/${p.id}`} className="text-reims font-medium hover:underline">{p.nombre}</Link></td>
                  <td>{p.email}</td>
                  <td>{p.es_admin ? <b>Administrador</b> : (pr ?? []).filter((x) => x.perfil_id === p.id).map((x) => roles?.find((r) => r.id === x.rol_id)?.nombre).join(", ") || <span className="text-reims-profundo/40">Sin roles</span>}</td>
                  <td>{p.activo ? "Activo" : <span className="text-red-700">Inactivo</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
