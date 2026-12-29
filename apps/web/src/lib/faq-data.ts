export type FaqCategory =
  | "All"
  | "Getting Started"
  | "Features & HUDs"
  | "Privacy & License";

export interface FaqEntry {
  category: Exclude<FaqCategory, "All">;
  q: string;
  plainAnswer: string;
  link?: {
    href: string;
    label: string;
    before: string;
    after: string;
    code?: string;
    afterCode?: string;
  };
}

export const FAQ_CATEGORIES: readonly FaqCategory[] = [
  "All",
  "Getting Started",
  "Features & HUDs",
  "Privacy & License",
];

export const FAQ_ENTRIES: readonly FaqEntry[] = [
  {
    category: "Getting Started",
    q: "What is Bezell?",
    plainAnswer:
      "Bezell is a free, source-available Dynamic Island–style utility for Windows 10 and 11 built natively in Rust (Tauri v2). It anchors quietly to any screen edge and expands with 360Hz+ liquid spring physics to give you 12 local-first widgets — Clock, Now Playing with synced lyrics & Cross-Source Media Switching, Focus Timer, Notes, Inbox, Clipboard, Volume Mixer, Quick Controls & Color Eyedropper, Keyless Weather, System Vitals, Coding Agents, and a drag-and-drop Files shelf — plus closed-pill Windows Live HUDs.",
  },
  {
    category: "Privacy & License",
    q: "Is Bezell really free with no subscription or account?",
    plainAnswer:
      "Yes. Bezell is 100% free forever for personal use with no trial timer, no account system, no analytics, and no paywall. Every line of source code is publicly readable on GitHub under the Bezell Source-Available Personal Use License.",
    link: {
      before:
        "Yes. Bezell is 100% free forever for personal use with no trial timer, no account system, no analytics, and no paywall. Every line of source code is publicly readable on GitHub under the ",
      href: "/terms",
      label: "Bezell Source-Available Personal Use License",
      after: ".",
    },
  },
  {
    category: "Features & HUDs",
    q: "Can I customize the closed idle pill or make it completely blank?",
    plainAnswer:
      "Yes. Open Settings → Appearance & Idle to pick independent Left and Right closed-pill slots — Clock, Date, Weather, Battery, Pinned Files, Unread Inbox, CPU / RAM, or None — or turn off the Idle Pill Display switch for a minimal blank stealth notch. Clicking any idle slot jumps straight to its matching widget.",
  },
  {
    category: "Features & HUDs",
    q: "How does auto-hide behave over maximized windows and fullscreen games?",
    plainAnswer:
      "Bezell uses tiered Win32 DWM & notification-state detection. Over maximized windows, it collapses quietly into a thin edge sensor and peeks down smoothly whenever an alert arrives (Caps/Num Lock, Bluetooth battery, power, media switches, notifications, or camera/mic activity) without stealing window focus. Over fullscreen games, videos, or Windows Focus Assist, it stays tucked away whenever the cursor is hidden. You can adjust the hide delay in Settings → Behavior & Hotkey.",
  },
  {
    category: "Getting Started",
    q: "Can I move Bezell to another edge, use a floating pill, or toggle it with a shortcut?",
    plainAnswer:
      "Yes. In Settings → Appearance & Idle you can switch between Notch and Floating shapes, dock to Top, Bottom, Left, or Right edges, choose Standard, Wide, or Tall sizes, pick any connected monitor, and customize colors. Press Alt+Shift+N (rebindable in Settings → Behavior & Hotkey) or left-click the system tray icon to expand or collapse from anywhere. Right-click the tray icon for Keep Awake, Pause Clipboard, Start with Windows, Position & Shape, and Re-anchor Island.",
  },
  {
    category: "Features & HUDs",
    q: "How do Cross-Source Media Switching and synced lyrics work?",
    plainAnswer:
      "Bezell monitors every active Windows SMTC media session at once. When multiple desktop or browser players (such as Spotify, YouTube Music, Chrome, Edge, or VLC) are active, clickable source pills appear at the top of Now Playing so you can switch playback controls without leaving your window. Synced lyrics resolve automatically via LRCLIB, YouTube Music timed lyrics, and lyrics.ovh with zero API keys and cache locally in SQLite.",
  },
  {
    category: "Privacy & License",
    q: "How do Camera & Microphone privacy alerts work?",
    plainAnswer:
      "Bezell reads Windows' local CapabilityAccessManager registry state only — it never opens, captures, or records your microphone or camera. When an app or browser meeting tab (such as Google Meet, Zoom, or Discord) activates your mic or webcam, the island identifies the active app and displays a live privacy indicator. You can silence trusted apps anytime under Settings → Privacy & Data.",
  },
  {
    category: "Features & HUDs",
    q: "How does the drag-and-drop Files shelf work?",
    plainAnswer:
      "Drag any file toward the screen edge where Bezell is docked to wake the island with a drop prompt and pin it as a lightweight local path reference (files are never copied or uploaded). You can also drag pinned files back out of the island directly into browsers, chat apps, or File Explorer using native Windows OLE drag-and-drop.",
  },
  {
    category: "Getting Started",
    q: "How do Coding Agents and Inbox notifications connect?",
    plainAnswer:
      "Coding Agents runs a local loopback-only HTTP hook bridge on 127.0.0.1 and watches local ~/.claude and ~/.codex session folders so permission and question prompts appear inside the island (inspect the port in Settings → Coding Agents). Inbox supports WinRT UserNotificationListener when packaged, plus a local loopback notification bridge for unpackaged builds and custom local alerts.",
  },
  {
    category: "Privacy & License",
    q: "Where is my data saved, and does Bezell make any network requests?",
    plainAnswer:
      "All notes, clipboard history, notifications, pinned file paths, and settings are stored exclusively in %LOCALAPPDATA%\\Bezell (SQLite + JSON). The only outbound network calls are optional, keyless lookups when you use Weather (Open-Meteo), Now Playing synced lyrics, or GitHub Releases update checks — never accounts, never analytics. See the full breakdown on our Privacy page.",
    link: {
      before:
        "All notes, clipboard history, notifications, pinned file paths, and settings are stored exclusively in ",
      code: "%LOCALAPPDATA%\\Bezell",
      afterCode:
        " (SQLite + JSON). The only outbound network calls are optional, keyless lookups when you use Weather (Open-Meteo), Now Playing synced lyrics, or GitHub Releases update checks — never accounts, never analytics. See the full breakdown on our ",
      href: "/privacy",
      label: "Privacy page",
      after: ".",
    },
  },
  {
    category: "Privacy & License",
    q: "Can I fork, re-host, or redistribute Bezell?",
    plainAnswer:
      "You are welcome to inspect the source code, build Bezell locally for your own personal use, and submit Pull Requests to the official GitHub repository. Re-hosting the website or simulator, cloning/rebranding the app, redistributing binaries, or commercial use is not permitted without written permission. Read the full terms on Terms & License.",
    link: {
      before:
        "You are welcome to inspect the source code, build Bezell locally for your own personal use, and submit Pull Requests to the official GitHub repository. Re-hosting the website or simulator, cloning/rebranding the app, redistributing binaries, or commercial use is not permitted without written permission. Read the full terms on ",
      href: "/terms",
      label: "Terms & License",
      after: ".",
    },
  },
];
