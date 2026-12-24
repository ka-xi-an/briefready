import type { Metadata } from "next";
import { Improvements } from "@/components/improvements/improvements";

export const metadata: Metadata = { title: "Improvements · BriefReady" };

export default function Page() {
  return <Improvements />;
}
