import type { Metadata } from "next";
import { MemberView } from "@/components/member-view";
import { MEMBERS } from "@/lib/timeline";

export function generateStaticParams() {
  return MEMBERS.map((member) => ({ slug: member.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const member = MEMBERS.find((item) => item.slug === slug);
  return { title: member ? member.name : "멤버" };
}

export default async function MemberPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <MemberView slug={slug} />;
}
