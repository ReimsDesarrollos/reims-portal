import PaginaLista from "@/components/PaginaLista";

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ q?: string }> }) {
  const { slug } = await params;
  const { q } = await searchParams;
  return <PaginaLista ambito="general" slug={slug} q={q} />;
}
