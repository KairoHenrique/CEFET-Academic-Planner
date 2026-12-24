import type { Metadata } from "next";
import { DownloadPageClient } from "@/components/download/DownloadPageClient";

export const metadata: Metadata = {
  title: "Baixar o app · ACME HUB",
  description:
    "Baixe o ACME HUB na Google Play no Android ou adicione o atalho na tela inicial no Android e iPhone.",
};

export default function DownloadPage() {
  return <DownloadPageClient />;
}
