import PaginaFicha from "@/components/PaginaFicha";

export default async function Page({ params }: { params: Promise<{ pid: string; slug: string; id: string }> }) {
  const { pid, slug, id } = await params;
  return <PaginaFicha ambito="proyecto" slug={slug} pid={pid} id={id} />;
}
