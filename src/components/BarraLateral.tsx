"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import * as Iconos from "lucide-react";
import type { Grupo } from "@/lib/navegacion";

type Props = {
  general: Grupo[];
  proyecto?: { id: string; nombre: string; grupos: Grupo[] };
  usuario: string;
  proyectos: { id: string; nombre: string }[];
};

export default function BarraLateral({ general, proyecto, usuario, proyectos }: Props) {
  const ruta = usePathname();
  const params = useSearchParams();
  const actual = params.toString() ? `${ruta}?${params}` : ruta;
  const [abiertos, setAbiertos] = useState<Record<string, boolean>>({});

  const renderGrupos = (grupos: Grupo[], prefijo: string) =>
    grupos.map((g) => {
      const clave = prefijo + g.titulo;
      const activo = g.enlaces.some((e) => e.ruta === actual || (e.ruta !== "/" && !e.ruta.includes("?") && ruta.startsWith(e.ruta + "/")));
      const abierto = abiertos[clave] ?? activo;
      const Icono = (Iconos as unknown as Record<string, Iconos.LucideIcon>)[g.icono] ?? Iconos.Circle;
      return (
        <div key={clave}>
          <button
            onClick={() => setAbiertos({ ...abiertos, [clave]: !abierto })}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[0.83rem] ${activo ? "text-white" : "text-white/75 hover:text-white"}`}
          >
            <Icono size={16} strokeWidth={1.6} />
            <span className="flex-1 text-left">{g.titulo}</span>
            <Iconos.ChevronRight size={14} className={`transition-transform ${abierto ? "rotate-90" : ""}`} />
          </button>
          {abierto && (
            <div className="ml-[1.35rem] border-l border-white/15 pl-2 mb-1">
              {g.enlaces.map((e) => {
                const sel = e.ruta === actual || (!e.ruta.includes("?") && e.ruta !== "/" && e.ruta.split("/").length > 3 && ruta.startsWith(e.ruta));
                return (
                  <Link key={e.ruta} href={e.ruta}
                    className={`block px-2.5 py-1.5 rounded text-[0.8rem] ${sel ? "bg-white/15 text-white font-medium" : "text-white/70 hover:text-white hover:bg-white/5"}`}>
                    {e.titulo}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      );
    });

  return (
    <aside className="w-64 shrink-0 bg-reims-profundo text-white flex flex-col h-screen sticky top-0">
      <Link href="/" className="px-5 pt-5 pb-4 block">
        <Image src="/marca/logo-horizontal-blanco.png" alt="REIMS Desarrollos en altura" width={180} height={40} priority />
      </Link>
      <div className="px-3 pb-3">
        <select
          className="w-full bg-white/10 text-white text-[0.8rem] rounded-md px-2 py-2 outline-none"
          value={proyecto?.id ?? ""}
          onChange={(e) => { window.location.href = e.target.value ? `/p/${e.target.value}` : "/"; }}
        >
          <option value="" className="text-black">Vista general</option>
          {proyectos.map((p) => <option key={p.id} value={p.id} className="text-black">{p.nombre}</option>)}
        </select>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 pb-4 space-y-0.5">
        {proyecto && (
          <>
            <div className="etiqueta !text-white/45 px-3 pt-2 pb-1 truncate">{proyecto.nombre}</div>
            {renderGrupos(proyecto.grupos, "p")}
            <div className="border-t border-white/10 my-3" />
          </>
        )}
        {renderGrupos(general, "g")}
      </nav>
      <div className="border-t border-white/10 px-4 py-3 text-[0.78rem] flex items-center justify-between">
        <Link href="/cuenta/clave" className="truncate text-white/80 hover:text-white" title="Cambiar mi clave">{usuario}</Link>
        <form action="/salir" method="post"><button className="text-white/60 hover:text-white" title="Cerrar sesión"><Iconos.LogOut size={15} /></button></form>
      </div>
    </aside>
  );
}
