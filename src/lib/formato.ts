export function dinero(valor: unknown, moneda = "ARS") {
  const n = Number(valor ?? 0);
  if (Number.isNaN(n)) return "";
  const s = n.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${moneda === "USD" ? "US$" : "$"} ${s}`;
}

export function numero(valor: unknown, decimales = 2) {
  const n = Number(valor ?? 0);
  return n.toLocaleString("es-AR", { maximumFractionDigits: decimales });
}

export function fecha(valor: unknown) {
  if (!valor) return "";
  const s = String(valor);
  const [a, m, d] = s.slice(0, 10).split("-");
  return d && m && a ? `${d}/${m}/${a}` : s;
}

export function mes(valor: string) {
  const [a, m] = valor.slice(0, 7).split("-");
  const nombres = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  return `${nombres[Number(m) - 1]} ${a.slice(2)}`;
}

export function legible(valor: unknown) {
  if (valor === null || valor === undefined) return "";
  return String(valor).replaceAll("_", " ");
}

// Momento actual (en el servidor, por request)
export function ahora() {
  return Date.now();
}
