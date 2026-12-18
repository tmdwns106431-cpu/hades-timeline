import type { Metadata } from "next";

export const metadata: Metadata = { title: "방송" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
