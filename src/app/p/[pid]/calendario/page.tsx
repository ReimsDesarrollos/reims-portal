import Link from "next/link";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";

export const metadata = { title: "Calendario" };
const NOMBRES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

export default async function Calendario({ params, searchParams }: { params: Promise<{ pid: string }>; searchParams: Promise<{ m?: string }> }) {
  const { pid } = await params;
  const { m } = await searchParams;
  const u = await usuarioActual();
  if (!u.puede("tareas")) return <SinPermiso />;
  const hoy = new Date();
  const [anio, mesN] = (m ?? `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`).split("-").map(Number);
  const desde = `${anio}-${String(mesN).padStart(2, "0")}-01`;
  const finMes = new Date(anio, mesN, 0).getDate();
  const hasta = `${anio}-${String(mesN).padStart(2, "0")}-${finMes}`;
  const s = await crearClienteServidor();
  const [ev, ta, cu, ch] = await Promise.all([
    s.from("eventos").select("id, titulo, fecha, hora").eq("proyecto_id", pid).gte("fecha", desde).lte("fecha", hasta),
    s.from("tareas").select("id, titulo, vencimiento").eq("proyecto_id", pid).neq("estado", "hecha").gte("vencimiento", desde).lte("vencimiento", hasta),
    s.from("cuotas_cliente").select("id, numero, vencimiento, estado").eq("proyecto_id", pid).neq("estado", "pagada").gte("vencimiento", desde).lte("vencimiento", hasta),
    s.from("cheques").select("id, numero, fecha_pago, tipo").eq("proyecto_id", pid).gte("fecha_pago", desde).lte("fecha_pago", hasta),
  ]);
  type Item = { dia: number; texto: string; clase: string; href: string };
  const items: Item[] = [
    ...(ev.data ?? []).map((e) => ({ dia: Number(e.fecha.slice(8)), texto: `${e.hora ? e.hora + " " : ""}${e.titulo}`, clase: "bg-reims text-white", href: `/p/${pid}/eventos/${e.id}` })),
    ...(ta.data ?? []).map((e) => ({ dia: Number(e.vencimiento.slice(8)), texto: `Tarea: ${e.titulo}`, clase: "bg-amber-100 text-amber-900", href: `/p/${pid}/tareas/${e.id}` })),
    ...(cu.data ?? []).map((e) => ({ dia: Number(e.vencimiento.slice(8)), texto: `Vence cuota ${e.numero}`, clase: "bg-sky-100 text-sky-900", href: `/p/${pid}/cuentas-corrientes/clientes` })),
    ...(ch.data ?? []).map((e) => ({ dia: Number(e.fecha_pago.slice(8)), texto: `Cheque ${e.tipo} ${e.numero}`, clase: "bg-slate-200 text-slate-800", href: `/p/${pid}/cheques/${e.id}` })),
  ];
  const primerDia = (new Date(anio, mesN - 1, 1).getDay() + 6) % 7; // lunes = 0
  const celdas = Array.from({ length: Math.ceil((primerDia + finMes) / 7) * 7 }, (_, i) => i - primerDia + 1);
  const mover = (d: number) => { const x = new Date(anio, mesN - 1 + d, 1); return `?m=${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`; };
  const esHoy = (d: number) => d === hoy.getDate() && mesN === hoy.getMonth() + 1 && anio === hoy.getFullYear();

  return (
    <>
      <Encabezado etiqueta="Tareas" titulo={`${NOMBRES[mesN - 1]} ${anio}`} descripcion="Eventos, vencimientos de tareas, cuotas de clientes y cheques.">
        <Link href={mover(-1)} className="boton-sec">‹ Anterior</Link>
        <Link href={mover(1)} className="boton-sec">Siguiente ›</Link>
        {u.puede("tareas", "crear") && <Link href={`/p/${pid}/eventos/nuevo`} className="boton">Nuevo evento</Link>}
      </Encabezado>
      <div className="p-8">
        <div className="tarjeta grid grid-cols-7 overflow-hidden">
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => <div key={d} className="etiqueta px-2 py-2 border-b border-linea">{d}</div>)}
          {celdas.map((d, i) => (
            <div key={i} className={`min-h-28 border-b border-r border-[#eef2f1] p-1.5 ${d < 1 || d > finMes ? "bg-niebla/60" : ""}`}>
              {d >= 1 && d <= finMes && (
                <>
                  <span className={`text-xs ${esHoy(d) ? "bg-reims text-white rounded-full px-1.5 py-0.5" : "text-reims-profundo/60"}`}>{d}</span>
                  <div className="space-y-1 mt-1">
                    {items.filter((x) => x.dia === d).map((x, j) => <Link key={j} href={x.href} className={`block text-[0.7rem] rounded px-1.5 py-0.5 truncate ${x.clase}`}>{x.texto}</Link>)}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
