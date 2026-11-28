import { PresentClient } from "@/components/PresentClient";

type PageProps = {
  params: Promise<{ code: string }>;
};

export default async function PresentPage({ params }: PageProps) {
  const { code } = await params;
  return <PresentClient code={code.toUpperCase()} />;
}
