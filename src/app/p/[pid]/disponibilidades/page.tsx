import Disponibilidades from "@/components/Disponibilidades";

export default async function Page({ params }: { params: Promise<{ pid: string }> }) {
  const { pid } = await params;
  return <Disponibilidades pid={pid} />;
}
