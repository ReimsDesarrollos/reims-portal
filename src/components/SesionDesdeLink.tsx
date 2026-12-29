"use client";

import { useEffect, useState } from "react";
import { crearClienteNavegador } from "@/lib/supabase/client";

// Los mails estándar de Supabase (invitación y recuperación) vuelven con la sesión en el
// fragmento de la URL (#access_token=...). Acá se toma esa sesión y se lleva a elegir la clave.
export default function SesionDesdeLink() {
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const h = new URLSearchParams(window.location.hash.slice(1));
    if (h.get("error_description")) {
      history.replaceState(null, "", "/login?aviso=link-vencido");
      window.location.reload();
      return;
    }
    const access_token = h.get("access_token");
    const refresh_token = h.get("refresh_token");
    if (!access_token || !refresh_token) return;
    const tipo = h.get("type");
    crearClienteNavegador().auth.setSession({ access_token, refresh_token }).then(({ error }) => {
      if (error) { setError("No pudimos validar el link. Pedí uno nuevo."); return; }
      window.location.replace(`/cuenta/clave${tipo === "invite" ? "?bienvenida=1" : ""}`);
    });
  }, []);
  return error ? <p className="text-sm text-red-700 mb-4">{error}</p> : null;
}
