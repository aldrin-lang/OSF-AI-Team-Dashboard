import { notFound } from "next/navigation";
import { PedroTab, type PedroTabKey } from "@/components/pedro/pedro-tabs";

// 21 Dec 2026: Pedro's tabs inside the dashboard (read-only).
export const dynamic = "force-dynamic";

const TITLES: Record<PedroTabKey, string> = {
  office: "Office", leads: "Leads", courtesy: "Courtesy calls", interviews: "Initial interviews", winback: "Win-back", guides: "Guidelines & Top 5",
};

export async function generateMetadata({ params }: { params: Promise<{ tab: string }> }) {
  const { tab } = await params;
  return { title: `Pedro · ${TITLES[tab as PedroTabKey] ?? "Pedro"}` };
}

export default async function Page({ params }: { params: Promise<{ tab: string }> }) {
  const { tab } = await params;
  if (!Object.hasOwn(TITLES, tab)) notFound();
  return <PedroTab tab={tab as PedroTabKey} />;
}
