import Image from "next/image";

export default function GuiaInstalacion() {
  return (
    <div className="max-w-2xl mx-auto py-16 px-6">
      <Image src="/marca/logo-horizontal.png" alt="REIMS" width={220} height={50} />
      <h1 className="text-2xl font-light mt-10 mb-2">Falta conectar la base de datos</h1>
      <p className="text-sm mb-6 text-reims-profundo/80">El portal necesita un proyecto de Supabase. Son tres pasos:</p>
      <ol className="list-decimal pl-5 space-y-3 text-sm">
        <li>Creá un proyecto en <b>supabase.com</b> y en el <b>SQL Editor</b> ejecutá, en orden, los archivos de <code>supabase/migrations</code>.</li>
        <li>En Vercel, cargá las variables <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (Supabase → Project Settings → API) y volvé a desplegar.</li>
        <li>Entrá al portal y creá tu cuenta: el primer usuario queda como administrador.</li>
      </ol>
    </div>
  );
}
