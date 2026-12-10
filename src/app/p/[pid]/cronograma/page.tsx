import Link from "next/link";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { ahora, fecha, mes } from "@/lib/formato";

export const metadata = { title: "Cronograma de obra" };
const DIA = 864e5;

export default async function Cronograma({ params }: { params: Promise<{ pid: string }> }) {
  const { pid } = await params;
  const u = await usuarioActual();
  if (!u.puede("obra")) return <SinPermiso />;
  const s = await crearClienteServidor();
  const { data } = await s.from("cronograma_tareas").select("*").eq("proyecto_id", pid).order("orden").order("inicio");
  const tareas = data ?? [];
  const hoyMs = ahora();
  const t = (d: string) => new Date(d + "T00:00:00").getTime();
  const ini = tareas.length ? Math.min(...tareas.map((x) => t(x.inicio))) : hoyMs;
  const fin = tareas.length ? Math.max(...tareas.map((x) => t(x.fin))) + DIA : hoyMs + 30 * DIA;
  const total = Math.max(DIA, fin - ini);
  const meses: string[] = [];
  for (let d = new Date(ini); d.getTime() <= fin; d.setMonth(d.getMonth() + 1, 1)) meses.push(d.toISOString().slice(0, 7));
  const hoy = ((hoyMs - ini) / total) * 100;

  return (
    <>
      <Encabezado etiqueta="Gestión de obra" titulo="Cronograma de obra" descripcion="Vista Gantt de las tareas. Para cargar o editar, usá 'Tareas del cronograma'.">
        {u.puede("obra", "crear") && <Link href={`/p/${pid}/tareas-de-obra/nuevo`} className="boton">Nueva tarea</Link>}
      </Encabezado>
      <div className="p-8">
        <div className="tarjeta overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="grid grid-cols-[260px_1fr] border-b border-linea">
              <div className="etiqueta px-4 py-2">Tarea</div>
              <div className="flex">{meses.map((m) => <div key={m} className="flex-1 text-[0.7rem] text-reims-profundo/60 py-2 border-l border-linea pl-1">{mes(m)}</div>)}</div>
            </div>
            {tareas.map((x) => {
              const izq = ((t(x.inicio) - ini) / total) * 100;
              const ancho = Math.max(0.8, ((t(x.fin) + DIA - t(x.inicio)) / total) * 100);
              const atrasada = t(x.fin) < hoyMs && Number(x.avance_pct) < 100;
              return (
                <div key={x.id} className="grid grid-cols-[260px_1fr] border-b border-[#eef2f1] hover:bg-niebla">
                  <Link href={`/p/${pid}/tareas-de-obra/${x.id}`} className="px-4 py-2 text-sm truncate hover:text-reims">
                    {x.nombre}<span className="block text-[0.7rem] text-reims-profundo/55">{fecha(x.inicio)} → {fecha(x.fin)} · {Number(x.avance_pct)}%</span>
                  </Link>
                  <div className="relative">
                    {hoy >= 0 && hoy <= 100 && <div className="absolute top-0 bottom-0 w-px bg-red-400/60" style={{ left: `${hoy}%` }} />}
                    <div className={`absolute top-3 h-5 rounded ${atrasada ? "bg-red-200" : "bg-reims-claro"}`} style={{ left: `${izq}%`, width: `${ancho}%` }} title={`${x.nombre}: ${x.avance_pct}%`}>
                      <div className={`h-full rounded ${atrasada ? "bg-red-500" : "bg-reims"}`} style={{ width: `${Math.min(100, Number(x.avance_pct))}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
            {!tareas.length && <p className="text-center py-12 text-sm text-reims-profundo/50">Todavía no hay tareas en el cronograma.</p>}
          </div>
        </div>
        <p className="text-xs text-reims-profundo/55 mt-2">La línea roja marca el día de hoy. En rojo, tareas vencidas sin terminar.</p>
      </div>
    </>
  );
}
