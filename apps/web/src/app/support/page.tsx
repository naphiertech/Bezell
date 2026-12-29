import type { Metadata } from "next";
import { SupportClient } from "@/components/SupportClient";
import { FAQ_ENTRIES } from "@/lib/faq-data";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  createPageMetadata,
} from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Support, Setup Guide & FAQ",
  description:
    "Answers about Bezell's 12 Windows widgets, privacy, and license, plus validated bug reports, feature requests, ideas, and support questions.",
  path: "/support",
});

const SUPPORT_BREADCRUMB_JSON_LD = buildBreadcrumbJsonLd([
  { name: "Home", path: "/" },
  { name: "Support & FAQ", path: "/support" },
]);

const SUPPORT_FAQ_JSON_LD = buildFaqJsonLd(FAQ_ENTRIES);

export default function SupportPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(SUPPORT_BREADCRUMB_JSON_LD),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(SUPPORT_FAQ_JSON_LD),
        }}
      />
      <SupportClient />
    </>
  );
}
