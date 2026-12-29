import type { Metadata } from "next";
import {
  CREATOR_WEBSITE_URL,
  GITHUB_LICENSE_URL,
  GITHUB_PROFILE_URL,
  GITHUB_REPO_URL,
  LINKEDIN_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
} from "./site";

export const OG_IMAGE_URL = `${SITE_URL}/opengraph-image`;

export function canonicalUrl(path: string): string {
  const trimmed = path.trim();
  if (!trimmed || trimmed === "/") {
    return `${SITE_URL}/`;
  }
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${SITE_URL}${normalized.replace(/\/+$/, "")}`;
}

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
}

export function createPageMetadata({
  title,
  description,
  path,
}: PageMetadataInput): Metadata {
  const url = canonicalUrl(path);
  const fullTitle = `${title} · ${SITE_NAME}`;

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "website",
      locale: "en_US",
      url,
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      images: [
        {
          url: OG_IMAGE_URL,
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [OG_IMAGE_URL],
    },
  };
}

export function buildWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: canonicalUrl("/"),
    description: SITE_DESCRIPTION,
    publisher: {
      "@type": "Person",
      name: "Naphier Awalie",
      url: CREATOR_WEBSITE_URL,
      sameAs: [GITHUB_PROFILE_URL, LINKEDIN_URL, CREATOR_WEBSITE_URL],
    },
  };
}

export function buildSoftwareApplicationJsonLd(softwareVersion?: string | null) {
  const node: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Windows 10, Windows 11",
    url: canonicalUrl("/"),
    downloadUrl: canonicalUrl("/download"),
    image: OG_IMAGE_URL,
    screenshot: OG_IMAGE_URL,
    license: GITHUB_LICENSE_URL,
    codeRepository: GITHUB_REPO_URL,
    isAccessibleForFree: true,
    featureList: [
      "Synced lyrics and Cross-Source Media Switching",
      "Windows Live Hardware HUDs (Power, Bluetooth battery, Brightness, Caps/Num Lock)",
      "Camera and Microphone privacy indicators",
      "Focus Timer with Pomodoro, Stopwatch, and Zen Mode",
      "Quick Controls, Keep Awake, and Color Eyedropper",
      "Keyless Open-Meteo Weather forecast",
      "System Vitals CPU, RAM, and Network monitor",
      "Local SQLite Clipboard history and Notes",
      "Per-app Windows Volume Mixer",
      "Bidirectional drag-and-drop Files shelf",
      "Local Coding Agents hook bridge (Claude Code and Codex)",
    ],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: {
      "@type": "Person",
      name: "Naphier Awalie",
      url: CREATOR_WEBSITE_URL,
      sameAs: [GITHUB_PROFILE_URL, LINKEDIN_URL, CREATOR_WEBSITE_URL],
    },
  };

  if (softwareVersion && softwareVersion.trim()) {
    node.softwareVersion = softwareVersion.trim();
  }

  return node;
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(items: readonly BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  };
}

export interface FaqJsonLdItem {
  q: string;
  plainAnswer: string;
}

export function buildFaqJsonLd(items: readonly FaqJsonLdItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.plainAnswer,
      },
    })),
  };
}
