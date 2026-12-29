"use client";

import { useState } from "react";

export default function CopiarLink({ link }: { link: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="flex gap-2 items-center">
      <input readOnly value={link} className="campo text-xs flex-1" onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="boton-sec shrink-0" onClick={async () => { await navigator.clipboard.writeText(link); setCopiado(true); }}>
        {copiado ? "Copiado" : "Copiar"}
      </button>
    </div>
  );
}
