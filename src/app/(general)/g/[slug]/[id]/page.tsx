import PaginaFicha from "@/components/PaginaFicha";

export default async function Page({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  return <PaginaFicha ambito="general" slug={slug} id={id} />;
}
