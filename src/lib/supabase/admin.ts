import "server-only";
import { createClient } from "@supabase/supabase-js";

// Cliente con la clave de servicio: solo para acciones de administración en el servidor
// (invitar usuarios, generar links de acceso). Nunca se expone al navegador.
export function crearClienteAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !clave) throw new Error("Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor.");
  return createClient(url, clave, { auth: { autoRefreshToken: false, persistSession: false } });
}
