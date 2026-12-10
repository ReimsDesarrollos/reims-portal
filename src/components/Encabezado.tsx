export default function Encabezado({ etiqueta, titulo, descripcion, children }: { etiqueta?: string; titulo: string; descripcion?: string; children?: React.ReactNode }) {
  return (
    <header className="bg-white border-b border-linea px-8 pt-7 pb-5 flex items-end justify-between gap-6">
      <div className="min-w-0">
        {etiqueta && <p className="etiqueta mb-1">{etiqueta}</p>}
        <h1 className="text-2xl font-light text-reims-profundo">{titulo}</h1>
        {descripcion && <p className="text-sm text-reims-profundo/70 mt-1 max-w-3xl">{descripcion}</p>}
      </div>
      <div className="flex gap-2 shrink-0">{children}</div>
    </header>
  );
}
