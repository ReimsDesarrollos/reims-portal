import PaginaLista from "@/components/PaginaLista";

export default async function Page({ params, searchParams }: { params: Promise<{ pid: string; slug: string }>; searchParams: Promise<{ q?: string }> }) {
  const { pid, slug } = await params;
  const { q } = await searchParams;
  return <PaginaLista ambito="proyecto" slug={slug} pid={pid} q={q} />;
}
