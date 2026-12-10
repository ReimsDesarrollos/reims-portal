import Link from "next/link";
import Image from "next/image";
import { Plus, Building2, MapPin } from "lucide-react";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { fecha, legible } from "@/lib/formato";

export const metadata = { title: "Proyectos" };

const TIPOS: Record<string, string> = { desarrollo: "Desarrollos", construccion: "Construcción", inmobiliaria: "Inmobiliaria" };

export default async function Inicio({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const u = await usuarioActual();
  const supabase = await crearClienteServidor();
  let consulta = supabase.from("proyectos").select("*").order("nombre");
  if (q) consulta = consulta.ilike("nombre", `%${q.replace(/[%,()]/g, " ")}%`);
  const { data: proyectos } = await consulta;
  const hora = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/Argentina/Buenos_Aires" }));
  const saludo = hora < 13 ? "Buenos días" : hora < 20 ? "Buenas tardes" : "Buenas noches";
  const grupos = Object.entries(TIPOS).map(([tipo, titulo]) => ({ tipo, titulo, lista: (proyectos ?? []).filter((p) => p.tipo === tipo) }));

  return (
    <>
      <header className="bg-reims-inst text-white px-10 pt-10 pb-8 relative overflow-hidden">
        <Image src="/marca/logo-vertical.jpg" alt="" width={260} height={260} className="absolute -right-10 -top-6 opacity-10 mix-blend-luminosity pointer-events-none" />
        <p className="etiqueta !text-white/70">REIMS Desarrollos · Portal de gestión</p>
        <h1 className="text-3xl font-extralight mt-2">{saludo}, {u.nombre.split(" ")[0]}</h1>
        <form className="mt-5 max-w-md">
          <input name="q" defaultValue={q} placeholder="Buscar proyecto…" className="w-full rounded-md px-3 py-2 text-sm text-reims-profundo bg-white outline-none" />
        </form>
      </header>
      <div className="p-10 space-y-10">
        {grupos.map((g) => (
          <section key={g.tipo}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="flex items-center gap-2 text-lg font-light"><Building2 size={18} className="text-reims" /> Proyectos · {g.titulo}</h2>
              {u.puede("proyectos", "crear") && g.tipo === "desarrollo" && <Link href="/g/proyectos/nuevo" className="boton"><Plus size={15} /> Nuevo proyecto</Link>}
            </div>
            {g.lista.length ? (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {g.lista.map((p) => (
                  <Link key={p.id} href={`/p/${p.id}`} className="tarjeta p-5 hover:border-reims transition-colors">
                    <div className="flex items-start justify-between">
                      <p className="text-lg font-medium text-reims-profundo">{p.nombre}</p>
                      <span className="text-[0.7rem] px-2 py-0.5 rounded-full bg-reims-claro">{legible(p.estado)}</span>
                    </div>
                    {(p.direccion || p.ciudad) && <p className="text-sm text-reims-profundo/65 flex items-center gap-1 mt-1"><MapPin size={13} /> {[p.direccion, p.ciudad].filter(Boolean).join(", ")}</p>}
                    <p className="etiqueta mt-4">{p.moneda} · {fecha(p.fecha_inicio) || "sin fecha"} → {fecha(p.fecha_fin) || "—"}</p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-reims-profundo/50 tarjeta p-8 text-center">No hay proyectos de {g.titulo.toLowerCase()}.</p>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
