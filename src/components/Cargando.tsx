// Pantalla de espera mientras el servidor arma la página: aparece apenas se hace clic.
export default function Cargando() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="animate-pulse">
      <header className="bg-white border-b border-linea px-8 pt-7 pb-5">
        <div className="h-3 w-24 rounded bg-reims-claro" />
        <div className="mt-3 h-7 w-72 rounded bg-reims-claro" />
      </header>
      <div className="px-8 py-6 space-y-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-10 rounded bg-white border border-linea" />
        ))}
      </div>
    </div>
  );
}
