import { redirect } from "next/navigation";

export default async function Page({ params }: { params: Promise<{ pid: string }> }) {
  const { pid } = await params;
  redirect(`/g/proyectos/${pid}`);
}
