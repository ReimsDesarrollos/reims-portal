import Marco from "@/components/Marco";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ pid: string }> }) {
  const { pid } = await params;
  return <Marco pid={pid}>{children}</Marco>;
}
