import Link from "next/link";
import { notFound } from "next/navigation";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { dinero, fecha } from "@/lib/formato";

const TITULOS: Record<string, string> = {
  "libro-diario": "Libro diario", mayor: "Mayor por cuenta contable", "sumas-y-saldos": "Sumas y saldos",
  balance: "Balance", resultados: "Estado de resultados",
};

type L = { fecha: string; numero: number; descripcion: string; cuenta_id: string; codigo: string; cuenta: string; tipo: string; debe: number; haber: number; detalle: string | null };

export default async function Reporte({ params, searchParams }: { params: Promise<{ pid: string; reporte: string }>; searchParams: Promise<{ desde?: string; hasta?: string; cuenta?: string }> }) {
  const { pid, reporte } = await params;
  const { desde, hasta, cuenta } = await searchParams;
  if (!TITULOS[reporte]) notFound();
  const u = await usuarioActual();
  if (!u.puede("contabilidad")) return <SinPermiso />;
  const s = await crearClienteServidor();
  let q = s.from("mayor_contable").select("*").eq("proyecto_id", pid).order("fecha").order("numero");
  if (desde) q = q.gte("fecha", desde);
  if (hasta) q = q.lte("fecha", hasta);
  const { data } = await q;
  const lineas = (data ?? []) as L[];
  const { data: cuentas } = await s.from("cuentas_contables").select("id, codigo, nombre, tipo").order("codigo");

  // Saldos por cuenta
  const saldos = new Map<string, { codigo: string; cuenta: string; tipo: string; debe: number; haber: number }>();
  for (const l of lineas) {
    const x = saldos.get(l.cuenta_id) ?? { codigo: l.codigo, cuenta: l.cuenta, tipo: l.tipo, debe: 0, haber: 0 };
    x.debe += Number(l.debe); x.haber += Number(l.haber);
    saldos.set(l.cuenta_id, x);
  }
  const lista = [...saldos.entries()].map(([id, x]) => ({ id, ...x })).sort((a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true }));
  const saldoNatural = (x: { tipo: string; debe: number; haber: number }) => ["activo", "egreso"].includes(x.tipo) ? x.debe - x.haber : x.haber - x.debe;
  const porTipo = (t: string) => lista.filter((x) => x.tipo === t);
  const totalTipo = (t: string) => porTipo(t).reduce((a, x) => a + saldoNatural(x), 0);
  const resultado = totalTipo("ingreso") - totalTipo("egreso");

  const Filtros = (
    <form className="flex flex-wrap items-end gap-3 mb-5">
      <label className="text-xs">Desde<input type="date" name="desde" defaultValue={desde} className="campo mt-1" /></label>
      <label className="text-xs">Hasta<input type="date" name="hasta" defaultValue={hasta} className="campo mt-1" /></label>
      {reporte === "mayor" && (
        <label className="text-xs">Cuenta
          <select name="cuenta" defaultValue={cuenta} className="campo mt-1 min-w-64">
            <option value="">Todas</option>
            {(cuentas ?? []).map((c) => <option key={c.id} value={c.id}>{c.codigo} · {c.nombre}</option>)}
          </select>
        </label>
      )}
      <button className="boton">Aplicar</button>
    </form>
  );

  const seccion = (titulo: string, tipo: string) => (
    <>
      <tr><td colSpan={2} className="font-semibold pt-4">{titulo}</td></tr>
      {porTipo(tipo).map((x) => <tr key={x.id}><td className="pl-6">{x.codigo} · {x.cuenta}</td><td className="num">{dinero(saldoNatural(x))}</td></tr>)}
      <tr><td className="pl-6 italic">Total {titulo.toLowerCase()}</td><td className="num font-semibold">{dinero(totalTipo(tipo))}</td></tr>
    </>
  );

  let cuerpo: React.ReactNode;
  if (reporte === "libro-diario") {
    const asientos = [...new Set(lineas.map((l) => l.numero))];
    cuerpo = (
      <table className="tabla">
        <thead><tr><th>Fecha</th><th>N°</th><th>Cuenta</th><th>Detalle</th><th className="num">Debe</th><th className="num">Haber</th></tr></thead>
        <tbody>
          {asientos.map((n) => {
            const ls = lineas.filter((l) => l.numero === n);
            return [
              <tr key={`h${n}`} className="bg-niebla"><td>{fecha(ls[0].fecha)}</td><td>{n}</td><td colSpan={4} className="font-medium">{ls[0].descripcion}</td></tr>,
              ...ls.map((l, i) => <tr key={`${n}-${i}`}><td /><td /><td className={Number(l.haber) ? "pl-8" : ""}>{l.codigo} · {l.cuenta}</td><td>{l.detalle}</td><td className="num">{Number(l.debe) ? dinero(l.debe) : ""}</td><td className="num">{Number(l.haber) ? dinero(l.haber) : ""}</td></tr>),
            ];
          })}
        </tbody>
      </table>
    );
  } else if (reporte === "mayor") {
    const ids = cuenta ? [cuenta] : lista.map((x) => x.id);
    cuerpo = ids.map((id) => {
      let saldo = 0;
      const ls = lineas.filter((l) => l.cuenta_id === id);
      const c = cuentas?.find((x) => x.id === id);
      return (
        <div key={id} className="mb-6">
          <h3 className="px-4 pt-4 font-medium">{c?.codigo} · {c?.nombre}</h3>
          <table className="tabla">
            <thead><tr><th>Fecha</th><th>Asiento</th><th>Descripción</th><th className="num">Debe</th><th className="num">Haber</th><th className="num">Saldo</th></tr></thead>
            <tbody>{ls.map((l, i) => { saldo += Number(l.debe) - Number(l.haber); return <tr key={i}><td>{fecha(l.fecha)}</td><td>{l.numero}</td><td>{l.descripcion}</td><td className="num">{Number(l.debe) ? dinero(l.debe) : ""}</td><td className="num">{Number(l.haber) ? dinero(l.haber) : ""}</td><td className="num">{dinero(saldo)}</td></tr>; })}
              {!ls.length && <tr><td colSpan={6} className="text-center py-4 text-reims-profundo/50">Sin movimientos.</td></tr>}</tbody>
          </table>
        </div>
      );
    });
  } else if (reporte === "sumas-y-saldos") {
    const td = lista.reduce((a, x) => a + x.debe, 0), th = lista.reduce((a, x) => a + x.haber, 0);
    cuerpo = (
      <table className="tabla">
        <thead><tr><th>Cuenta</th><th className="num">Debe</th><th className="num">Haber</th><th className="num">Saldo deudor</th><th className="num">Saldo acreedor</th></tr></thead>
        <tbody>{lista.map((x) => <tr key={x.id}><td><Link className="text-reims hover:underline" href={`/p/${pid}/contabilidad/mayor?cuenta=${x.id}`}>{x.codigo} · {x.cuenta}</Link></td><td className="num">{dinero(x.debe)}</td><td className="num">{dinero(x.haber)}</td><td className="num">{x.debe > x.haber ? dinero(x.debe - x.haber) : ""}</td><td className="num">{x.haber > x.debe ? dinero(x.haber - x.debe) : ""}</td></tr>)}</tbody>
        <tfoot><tr className="font-semibold"><td>Totales</td><td className="num">{dinero(td)}</td><td className="num">{dinero(th)}</td><td colSpan={2} className={`num ${Math.abs(td - th) > 0.005 ? "text-red-700" : "text-emerald-700"}`}>{Math.abs(td - th) > 0.005 ? "No balancea" : "Balancea"}</td></tr></tfoot>
      </table>
    );
  } else if (reporte === "balance") {
    cuerpo = (
      <table className="tabla max-w-3xl">
        <tbody>
          {seccion("Activo", "activo")}
          {seccion("Pasivo", "pasivo")}
          {seccion("Patrimonio neto", "patrimonio")}
          <tr><td className="pl-6">Resultado del período</td><td className="num">{dinero(resultado)}</td></tr>
          <tr className="font-semibold"><td className="pt-4">Pasivo + Patrimonio neto + Resultado</td><td className="num pt-4">{dinero(totalTipo("pasivo") + totalTipo("patrimonio") + resultado)}</td></tr>
        </tbody>
      </table>
    );
  } else {
    cuerpo = (
      <table className="tabla max-w-3xl">
        <tbody>
          {seccion("Ingresos", "ingreso")}
          {seccion("Egresos", "egreso")}
          <tr className="font-semibold text-lg"><td className="pt-4">Resultado</td><td className={`num pt-4 ${resultado < 0 ? "text-red-700" : "text-emerald-700"}`}>{dinero(resultado)}</td></tr>
        </tbody>
      </table>
    );
  }

  return (
    <>
      <Encabezado etiqueta="Contabilidad" titulo={TITULOS[reporte]} />
      <div className="p-8">
        {Filtros}
        <div className="tarjeta overflow-x-auto p-1">
          {lineas.length ? cuerpo : <p className="text-center py-12 text-sm text-reims-profundo/50">No hay asientos en el período.</p>}
        </div>
      </div>
    </>
  );
}
