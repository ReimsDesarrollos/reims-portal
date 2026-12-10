import Link from "next/link";
import { notFound } from "next/navigation";
import Encabezado from "@/components/Encabezado";
import SinPermiso from "@/components/SinPermiso";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/sesion";
import { dinero, fecha } from "@/lib/formato";

const CONF = {
  proveedores: { vista: "cc_proveedores", fk: "proveedor_id", tabla: "proveedores", etiqueta: "razon_social", permiso: "proveedores", titulo: "Cuentas corrientes de proveedores", saldo: "Saldo a pagar" },
  clientes: { vista: "cc_clientes", fk: "cliente_id", tabla: "clientes", etiqueta: "nombre", permiso: "clientes", titulo: "Cuentas corrientes de clientes", saldo: "Saldo a cobrar" },
  inversores: { vista: "cc_inversores", fk: "inversor_id", tabla: "inversores", etiqueta: "nombre", permiso: "inversores", titulo: "Cuentas corrientes de inversores", saldo: "Capital aportado neto" },
} as const;

type Mov = { fecha: string; detalle: string; debe: number; haber: number; moneda: string } & Record<string, string | number>;

export default async function CuentasCorrientes({ params, searchParams }: { params: Promise<{ pid: string; tipo: string }>; searchParams: Promise<{ id?: string }> }) {
  const { pid, tipo } = await params;
  const { id } = await searchParams;
  const c = CONF[tipo as keyof typeof CONF];
  if (!c) notFound();
  const u = await usuarioActual();
  if (!u.puede(c.permiso)) return <SinPermiso />;
  const s = await crearClienteServidor();
  const { data } = await s.from(c.vista).select("*").eq("proyecto_id", pid).order("fecha");
  const movs = (data ?? []) as Mov[];
  const ids = [...new Set(movs.map((m) => String(m[c.fk])))];
  const { data: ents } = ids.length ? await s.from(c.tabla).select(`id, ${c.etiqueta}`).in("id", ids) : { data: [] };
  const nombre = (x: string) => ((ents ?? []) as unknown as Record<string, string>[]).find((e) => e.id === x)?.[c.etiqueta] ?? "—";
  // inversores: saldo = haber - debe (aportes - retiros); resto: debe - haber
  const signo = tipo === "inversores" ? -1 : 1;

  if (id) {
    const propios = movs.filter((m) => m[c.fk] === id);
    const porMoneda = [...new Set(propios.map((m) => m.moneda))];
    return (
      <>
        <Encabezado etiqueta={c.titulo} titulo={nombre(id)}>
          <Link href={`/p/${pid}/cuentas-corrientes/${tipo}`} className="boton-sec">Volver</Link>
        </Encabezado>
        <div className="p-8 space-y-6">
          {porMoneda.map((mon) => {
            let saldo = 0;
            return (
              <div key={mon} className="tarjeta overflow-x-auto">
                <h2 className="px-5 pt-4 font-medium">Movimientos en {mon}</h2>
                <table className="tabla">
                  <thead><tr><th>Fecha</th><th>Detalle</th><th className="num">Debe</th><th className="num">Haber</th><th className="num">Saldo</th></tr></thead>
                  <tbody>
                    {propios.filter((m) => m.moneda === mon).map((m, i) => {
                      saldo += signo * (Number(m.debe) - Number(m.haber));
                      return <tr key={i}><td>{fecha(m.fecha)}</td><td>{String(m.detalle).replaceAll("_", " ")}</td><td className="num">{Number(m.debe) ? dinero(m.debe, mon) : ""}</td><td className="num">{Number(m.haber) ? dinero(m.haber, mon) : ""}</td><td className="num font-medium">{dinero(saldo, mon)}</td></tr>;
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
          {!propios.length && <p className="text-sm text-reims-profundo/50">Sin movimientos.</p>}
        </div>
      </>
    );
  }

  const resumen = new Map<string, { id: string; moneda: string; debe: number; haber: number }>();
  for (const m of movs) {
    const k = m[c.fk] + "|" + m.moneda;
    const r = resumen.get(k) ?? { id: String(m[c.fk]), moneda: m.moneda, debe: 0, haber: 0 };
    r.debe += Number(m.debe); r.haber += Number(m.haber);
    resumen.set(k, r);
  }
  const filas = [...resumen.values()].sort((a, b) => nombre(a.id).localeCompare(nombre(b.id)));
  return (
    <>
      <Encabezado etiqueta="Cuentas corrientes" titulo={c.titulo} />
      <div className="p-8">
        <div className="tarjeta overflow-x-auto">
          <table className="tabla">
            <thead><tr><th>{tipo === "proveedores" ? "Proveedor" : tipo === "clientes" ? "Cliente" : "Inversor"}</th><th>Moneda</th><th className="num">Debe</th><th className="num">Haber</th><th className="num">{c.saldo}</th></tr></thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.id + f.moneda}>
                  <td><Link href={`?id=${f.id}`} className="text-reims font-medium hover:underline">{nombre(f.id)}</Link></td>
                  <td>{f.moneda}</td><td className="num">{dinero(f.debe, f.moneda)}</td><td className="num">{dinero(f.haber, f.moneda)}</td>
                  <td className="num font-medium">{dinero(signo * (f.debe - f.haber), f.moneda)}</td>
                </tr>
              ))}
              {!filas.length && <tr><td colSpan={5} className="text-center py-10 text-reims-profundo/50">Sin movimientos todavía.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
