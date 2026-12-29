import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { crearClienteServidor } from "@/lib/supabase/server";

// Destino de los links de invitación y de "Olvidé mi clave".
// Valida el token, abre la sesión y lleva a elegir la clave.
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const tipo = url.searchParams.get("type") as EmailOtpType | null;
  const destino = url.clone();
  destino.search = "";
  const codigo = url.searchParams.get("code");
  if (codigo) {
    // "Olvidé mi clave" pedido desde este mismo navegador (flujo PKCE)
    const supabase = await crearClienteServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) {
      destino.pathname = "/cuenta/clave";
      return NextResponse.redirect(destino);
    }
  }
  if (tokenHash && tipo) {
    const supabase = await crearClienteServidor();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo });
    if (!error) {
      destino.pathname = tipo === "invite" || tipo === "recovery" ? "/cuenta/clave" : "/";
      if (tipo === "invite") destino.searchParams.set("bienvenida", "1");
      return NextResponse.redirect(destino);
    }
  }
  destino.pathname = "/login";
  destino.searchParams.set("aviso", "link-vencido");
  return NextResponse.redirect(destino);
}
