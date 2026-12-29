import Link from "next/link";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { crearClienteAdmin } from "@/lib/supabase/admin";

export const metadata = { title: "Usuarios" };

async function listarCuentas() {
  try {
    const { data } = await crearClienteAdmin().auth.admin.listUsers({ perPage: 1000 });
    return data?.users ?? [];
  } catch {
    return [];
  }
}

export default async function Usuarios() {
  const u = await usuarioActual();
  if (!u.puede("usuarios")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const [{ data: perfiles }, { data: pr }, { data: roles }, cuentas] = await Promise.all([
    s.from("perfiles").select("*").order("nombre"),
    s.from("perfil_roles").select("*"),
    s.from("roles").select("id, nombre"),
    listarCuentas(),
  ]);
  // Quien nunca entró todavía tiene la invitación pendiente
  const pendientes = new Set(cuentas.filter((c) => !c.last_sign_in_at).map((c) => c.id));
  return (
    <>
      <Encabezado etiqueta="Configuración" titulo="Usuarios" descripcion="Invitá a cada persona con su mail y elegí su rol y sus proyectos. Le llega un mail para elegir su clave.">
        {u.puede("usuarios", "crear") && <Link href="/g/usuarios/invitar" className="boton">Invitar usuario</Link>}
      </Encabezado>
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
                  <td>{!p.activo ? <span className="text-red-700">Inactivo</span> : pendientes.has(p.id) ? <span className="text-amber-700">Invitación pendiente</span> : "Activo"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
