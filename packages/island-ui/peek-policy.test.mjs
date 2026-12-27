import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyLiveHudPriority,
  evaluateActiveEventPeek,
  formatFirstLaunchWelcomeMessage,
  resolvePeekClickWidget,
  shouldAllowEventPeek,
  shouldTriggerFirstLaunchPeek,
} from "./src/peek-policy.ts";
import {
  LIQUID_BOUNCE_SPRING,
  LIQUID_COLLAPSE_SPRING,
  LIQUID_CRISP_SPRING,
  LIQUID_EXPAND_SPRING,
  LIQUID_PROXIMITY_SPRING,
  WIDGET_DIRECTIONAL_VARIANTS,
  computeWidgetSlideDirection,
  crispTransformTemplate,
  selectIslandShellSpring,
} from "./src/motion.ts";
import {
  computeRubberBandDisplacement,
  evaluateShapeDragFrame,
  projectPullDelta,
  shouldEngageShapeDrag,
} from "./src/drag-morph.ts";
import {
  computeIdlePillBounds,
  resolveIdlePillSlots,
  resolveIdleSlotClickWidget,
} from "./src/idle-pill.ts";

const baseSettings = {
  hideOnMaximized: true,
  hideOnFullscreen: true,
  peekOnEventsWhileHidden: true,
};

test("classifyLiveHudPriority assigns passive, hardware, and critical tiers", () => {
  assert.equal(
    classifyLiveHudPriority({ kind: "lock-key", key: "caps", enabled: true, timestamp: 1 }),
    "hardware"
  );
  assert.equal(
    classifyLiveHudPriority({ kind: "volume", volume: 60, muted: false, timestamp: 1 }),
    "hardware"
  );
  assert.equal(
    classifyLiveHudPriority({
      kind: "power",
      percent: 15,
      charging: false,
      pluggedIn: false,
      lowBattery: true,
      label: "Low battery",
      timestamp: 1,
    }),
    "critical"
  );
  assert.equal(
    classifyLiveHudPriority({
      kind: "power",
      percent: 80,
      charging: true,
      pluggedIn: true,
      lowBattery: false,
      label: "Charging",
      timestamp: 1,
    }),
    "hardware"
  );
  assert.equal(
    classifyLiveHudPriority({
      kind: "focus-complete",
      label: "Focus complete",
      detail: "Break · 5m",
      timestamp: 1,
    }),
    "critical"
  );
  assert.equal(
    classifyLiveHudPriority({
      kind: "privacy",
      device: "mic",
      appName: "Discord",
      timestamp: 1,
    }),
    "passive"
  );
});

test("shouldAllowEventPeek enforces maximized vs fullscreen, Focus Assist, and toggle gates", () => {
  // Already visible -> no peek needed
  assert.equal(
    shouldAllowEventPeek({
      hideState: { mode: "visible", focusAssistQuiet: false },
      ...baseSettings,
      priority: "hardware",
    }),
    false
  );

  // Maximized -> hardware and passive peek normally
  assert.equal(
    shouldAllowEventPeek({
      hideState: { mode: "maximized", focusAssistQuiet: false },
      ...baseSettings,
      priority: "hardware",
    }),
    true
  );
  assert.equal(
    shouldAllowEventPeek({
      hideState: { mode: "maximized", focusAssistQuiet: false },
      ...baseSettings,
      priority: "passive",
    }),
    true
  );

  // Focus Assist -> suppresses passive peeks, keeps hardware and critical
  assert.equal(
    shouldAllowEventPeek({
      hideState: { mode: "maximized", focusAssistQuiet: true },
      ...baseSettings,
      priority: "passive",
    }),
    false
  );
  assert.equal(
    shouldAllowEventPeek({
      hideState: { mode: "maximized", focusAssistQuiet: true },
      ...baseSettings,
      priority: "hardware",
    }),
    true
  );

  // True fullscreen -> only critical breaks through
  assert.equal(
    shouldAllowEventPeek({
      hideState: { mode: "fullscreen", focusAssistQuiet: false },
      ...baseSettings,
      priority: "hardware",
    }),
    false
  );
  assert.equal(
    shouldAllowEventPeek({
      hideState: { mode: "fullscreen", focusAssistQuiet: false },
      ...baseSettings,
      priority: "passive",
    }),
    false
  );
  assert.equal(
    shouldAllowEventPeek({
      hideState: { mode: "fullscreen", focusAssistQuiet: false },
      ...baseSettings,
      priority: "critical",
    }),
    true
  );

  // Master toggle off blocks automatic peeks, but user-launched eyedropper still shows
  assert.equal(
    shouldAllowEventPeek({
      hideState: { mode: "maximized", focusAssistQuiet: false },
      ...baseSettings,
      peekOnEventsWhileHidden: false,
      priority: "critical",
    }),
    false
  );
  assert.equal(
    shouldAllowEventPeek({
      hideState: { mode: "maximized", focusAssistQuiet: false },
      ...baseSettings,
      peekOnEventsWhileHidden: false,
      priority: "hardware",
      alwaysShowWhenActive: true,
    }),
    true
  );
});

test("evaluateActiveEventPeek coordinates expanded, fullscreen, and active sources", () => {
  assert.equal(
    evaluateActiveEventPeek({
      expanded: true,
      hideState: { mode: "maximized", focusAssistQuiet: false },
      settings: baseSettings,
      bannerActive: true,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: false,
    }),
    false
  );
  assert.equal(
    evaluateActiveEventPeek({
      expanded: false,
      hideState: { mode: "fullscreen", focusAssistQuiet: false },
      settings: baseSettings,
      bannerActive: true,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: false,
    }),
    false
  );
  assert.equal(
    evaluateActiveEventPeek({
      expanded: false,
      hideState: { mode: "maximized", focusAssistQuiet: false },
      settings: baseSettings,
      bannerActive: true,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: false,
    }),
    true
  );
  assert.equal(
    evaluateActiveEventPeek({
      expanded: false,
      hideState: { mode: "maximized", focusAssistQuiet: true },
      settings: baseSettings,
      bannerActive: false,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: true,
    }),
    false
  );
  assert.equal(
    evaluateActiveEventPeek({
      expanded: false,
      hideState: { mode: "fullscreen", focusAssistQuiet: true },
      settings: baseSettings,
      bannerActive: false,
      eyedropperActive: false,
      liveHud: {
        kind: "focus-complete",
        label: "Focus complete",
        detail: "Break · 5m",
        timestamp: 1,
      },
      mediaPeekActive: false,
    }),
    true
  );
});

test("resolvePeekClickWidget deep-links to matching widgets with disabled fallback", () => {
  const all = ["clock", "now-playing", "focus-timer", "inbox", "volume-mixer", "controls"];

  assert.equal(
    resolvePeekClickWidget({
      bannerActive: true,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: false,
      visibleWidgets: all,
      fallbackWidget: "clock",
    }),
    "inbox"
  );
  assert.equal(
    resolvePeekClickWidget({
      bannerActive: false,
      eyedropperActive: false,
      liveHud: { kind: "volume", volume: 50, muted: false, timestamp: 1 },
      mediaPeekActive: false,
      visibleWidgets: all,
      fallbackWidget: "clock",
    }),
    "volume-mixer"
  );
  assert.equal(
    resolvePeekClickWidget({
      bannerActive: false,
      eyedropperActive: false,
      liveHud: {
        kind: "bluetooth",
        deviceName: "WH-1000XM5",
        connected: true,
        batteryPercent: 88,
        timestamp: 1,
      },
      mediaPeekActive: false,
      visibleWidgets: all,
      fallbackWidget: "clock",
    }),
    "controls"
  );
  assert.equal(
    resolvePeekClickWidget({
      bannerActive: false,
      eyedropperActive: false,
      liveHud: {
        kind: "focus-complete",
        label: "Focus complete",
        detail: "Break · 5m",
        timestamp: 1,
      },
      mediaPeekActive: false,
      visibleWidgets: all,
      fallbackWidget: "clock",
    }),
    "focus-timer"
  );
  assert.equal(
    resolvePeekClickWidget({
      bannerActive: false,
      eyedropperActive: false,
      liveHud: { kind: "lock-key", key: "caps", enabled: true, timestamp: 1 },
      mediaPeekActive: false,
      visibleWidgets: all,
      fallbackWidget: "clock",
    }),
    "clock"
  );
  assert.equal(
    resolvePeekClickWidget({
      bannerActive: false,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: true,
      visibleWidgets: all,
      fallbackWidget: "clock",
    }),
    "now-playing"
  );
  // Active playback (even after 2.6s mediaPeekActive expires) routes to now-playing
  assert.equal(
    resolvePeekClickWidget({
      bannerActive: false,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: false,
      mediaIsPlaying: true,
      visibleWidgets: all,
      fallbackWidget: "clock",
    }),
    "now-playing"
  );
  // Running focus timer takes priority over playing music
  assert.equal(
    resolvePeekClickWidget({
      bannerActive: false,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: false,
      focusTimerRunning: true,
      mediaIsPlaying: true,
      visibleWidgets: all,
      fallbackWidget: "clock",
    }),
    "focus-timer"
  );
  // Waiting coding agent routes to coding-agents when idle
  assert.equal(
    resolvePeekClickWidget({
      bannerActive: false,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: false,
      agentPromptActive: true,
      visibleWidgets: [...all, "coding-agents"],
      fallbackWidget: "clock",
    }),
    "coding-agents"
  );
  // Disabling smart click routing always stays on fallback widget
  assert.equal(
    resolvePeekClickWidget({
      bannerActive: true,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: true,
      mediaIsPlaying: true,
      smartRoutingEnabled: false,
      visibleWidgets: all,
      fallbackWidget: "clock",
    }),
    "clock"
  );
  // Disabled widget falls back cleanly
  assert.equal(
    resolvePeekClickWidget({
      bannerActive: true,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: false,
      visibleWidgets: ["clock"],
      fallbackWidget: "clock",
    }),
    "clock"
  );
});

test("crispTransformTemplate clears residual subpixel transforms and identity scale to none at rest", () => {
  assert.equal(crispTransformTemplate({ x: 0, y: 0 }, "translateY(0px)"), "none");
  assert.equal(
    crispTransformTemplate({ x: "0px", y: "-0.08px", scale: 1 }, "translateY(-0.08px) scale(1)"),
    "none"
  );
  assert.equal(
    crispTransformTemplate({ x: "0px", y: "0px", scale: 1.024 }, "scale(1.024)"),
    "scale(1.024)"
  );
  assert.equal(
    crispTransformTemplate({ x: "0px", y: "-46px" }, "translateY(-46px)"),
    "translateY(-46px)"
  );
});

test("selectIslandShellSpring applies asymmetric bouncy open vs crisp collapse physics", () => {
  assert.equal(
    selectIslandShellSpring({
      expanded: true,
      wasExpanded: false,
      shapeChanged: false,
      hasLiveOverlay: false,
      proximityActive: false,
    }),
    LIQUID_EXPAND_SPRING
  );
  assert.equal(
    selectIslandShellSpring({
      expanded: false,
      wasExpanded: true,
      shapeChanged: false,
      hasLiveOverlay: false,
      proximityActive: false,
    }),
    LIQUID_COLLAPSE_SPRING
  );
  assert.equal(
    selectIslandShellSpring({
      expanded: false,
      wasExpanded: false,
      shapeChanged: true,
      hasLiveOverlay: false,
      proximityActive: false,
    }),
    LIQUID_BOUNCE_SPRING
  );
  assert.equal(
    selectIslandShellSpring({
      expanded: false,
      wasExpanded: false,
      shapeChanged: false,
      hasLiveOverlay: false,
      proximityActive: true,
    }),
    LIQUID_PROXIMITY_SPRING
  );
  assert.equal(
    selectIslandShellSpring({
      expanded: true,
      wasExpanded: false,
      shapeChanged: true,
      hasLiveOverlay: false,
      proximityActive: false,
      bouncy: false,
    }),
    LIQUID_CRISP_SPRING
  );
});

test("drag-morph disambiguates clicks from drags, rubber-bands across all 4 edges, and commits on threshold or flick", () => {
  // Fast sloppy click with slight diagonal drift must NOT engage drag
  assert.equal(shouldEngageShapeDrag(4, 2), false);
  assert.equal(shouldEngageShapeDrag(8, 9), false);
  assert.equal(shouldEngageShapeDrag(8, 3), true);

  // Pull-axis projection matches all 4 edges
  assert.equal(projectPullDelta("top", 0, 20).pullDelta, 20);
  assert.equal(projectPullDelta("bottom", 0, -20).pullDelta, 20);
  assert.equal(projectPullDelta("left", 20, 0).pullDelta, 20);
  assert.equal(projectPullDelta("right", -20, 0).pullDelta, 20);

  // Pulling Notch down past 24px previews Floating, retracts ears, and commits on release
  const detach = evaluateShapeDragFrame({
    shape: "notch",
    edge: "top",
    dx: 2,
    dy: 28,
    elapsedMs: 180,
    alreadyEngaged: false,
  });
  assert.equal(detach.engaged, true);
  assert.equal(detach.crossedThreshold, true);
  assert.equal(detach.previewShape, "floating");
  assert.equal(detach.shouldCommitOnRelease, true);
  assert.equal(detach.targetShapeOnRelease, "floating");
  assert.equal(detach.earProgress, 0);
  assert.ok(detach.offsetY > 12 && detach.offsetY < 38);

  // Pushing Floating Pill up past 24px previews Notch, blooms ears, and commits on release
  const dock = evaluateShapeDragFrame({
    shape: "floating",
    edge: "top",
    dx: 0,
    dy: -26,
    elapsedMs: 160,
    alreadyEngaged: false,
  });
  assert.equal(dock.engaged, true);
  assert.equal(dock.crossedThreshold, true);
  assert.equal(dock.previewShape, "notch");
  assert.equal(dock.shouldCommitOnRelease, true);
  assert.equal(dock.targetShapeOnRelease, "notch");
  assert.equal(dock.earProgress, 1);
  assert.ok(dock.offsetY < -8 && dock.offsetY > -15);

  // Fast downward flick of 15px in 30ms commits even below 24px distance threshold
  const flick = evaluateShapeDragFrame({
    shape: "notch",
    edge: "top",
    dx: 0,
    dy: 15,
    elapsedMs: 30,
    alreadyEngaged: true,
  });
  assert.equal(flick.crossedThreshold, false);
  assert.equal(flick.shouldCommitOnRelease, true);
  assert.equal(flick.targetShapeOnRelease, "floating");

  // Over-pulling further down on an already-Floating pill rubber-bands gently and never flips shape
  const overPull = evaluateShapeDragFrame({
    shape: "floating",
    edge: "top",
    dx: 0,
    dy: 40,
    elapsedMs: 200,
    alreadyEngaged: true,
  });
  assert.equal(overPull.shouldCommitOnRelease, false);
  assert.equal(overPull.previewShape, "floating");
  assert.ok(overPull.offsetY > 0 && overPull.offsetY < 9);
  assert.ok(computeRubberBandDisplacement("notch", -50) > -9);
});

test("resolveIdlePillSlots balances default pair, falls back before city is set, and shrinks when empty", () => {
  const readyWeather = { status: "ready", city: "Manila" };
  const unconfiguredWeather = { status: "unconfigured", city: "" };
  const desktopVitals = { batteryPresent: false, batteryPercent: null, timestamp: 0 };
  const laptopVitals = { batteryPresent: true, batteryPercent: 86, timestamp: 123 };

  // Default balanced pair with configured weather -> Clock + Weather
  const pair = resolveIdlePillSlots({
    idlePill: { enabled: true, leftSlot: "clock", rightSlot: "weather", timeFormat: "auto" },
    weather: readyWeather,
    weatherShowInClosedPill: true,
    vitals: desktopVitals,
    pinnedFilesCount: 0,
    unreadInboxCount: 0,
  });
  assert.equal(pair.layout, "pair");
  assert.equal(pair.left?.kind, "clock");
  assert.equal(pair.right?.kind, "weather");

  // Default pair before city is configured -> auto-falls back to Date + Clock
  const fallbackPair = resolveIdlePillSlots({
    idlePill: { enabled: true, leftSlot: "clock", rightSlot: "weather", timeFormat: "12h" },
    weather: unconfiguredWeather,
    weatherShowInClosedPill: true,
    vitals: desktopVitals,
    pinnedFilesCount: 0,
    unreadInboxCount: 0,
  });
  assert.equal(fallbackPair.layout, "pair");
  assert.equal(fallbackPair.left?.kind, "date");
  assert.equal(fallbackPair.right?.kind, "clock");

  // Master toggle off -> blank stealth notch with minimal width
  const disabled = resolveIdlePillSlots({
    idlePill: { enabled: false, leftSlot: "clock", rightSlot: "weather", timeFormat: "auto" },
    weather: readyWeather,
    weatherShowInClosedPill: true,
    vitals: laptopVitals,
    pinnedFilesCount: 3,
    unreadInboxCount: 2,
  });
  assert.equal(disabled.layout, "empty");
  const blankDims = computeIdlePillBounds({
    shape: "notch",
    resolution: disabled,
    hasLeftIndicators: false,
    hasRightIndicators: false,
  });
  assert.equal(blankDims.width, 152);

  // Single slot (only Clock, right = Battery on desktop without battery) -> shrinks to single centered layout
  const single = resolveIdlePillSlots({
    idlePill: { enabled: true, leftSlot: "clock", rightSlot: "battery", timeFormat: "24h" },
    weather: readyWeather,
    weatherShowInClosedPill: true,
    vitals: desktopVitals,
    pinnedFilesCount: 0,
    unreadInboxCount: 0,
  });
  assert.equal(single.layout, "single");
  assert.equal(single.left?.kind, "clock");
  assert.equal(single.right, null);
  const singleDims = computeIdlePillBounds({
    shape: "notch",
    resolution: single,
    hasLeftIndicators: false,
    hasRightIndicators: false,
  });
  assert.ok(singleDims.width <= 176);

  // Conditional badges hide at 0 and show when > 0
  const badges = resolveIdlePillSlots({
    idlePill: { enabled: true, leftSlot: "files", rightSlot: "inbox", timeFormat: "auto" },
    weather: readyWeather,
    weatherShowInClosedPill: true,
    vitals: laptopVitals,
    pinnedFilesCount: 2,
    unreadInboxCount: 4,
  });
  assert.equal(badges.layout, "pair");
  assert.equal(badges.left?.kind, "files");
  assert.equal(badges.right?.kind, "inbox");
});

test("resolveIdleSlotClickWidget routes to matching widget and falls back if disabled", () => {
  const all = ["clock", "weather", "vitals", "files", "inbox"];
  assert.equal(resolveIdleSlotClickWidget("clock", all, "notes"), "clock");
  assert.equal(resolveIdleSlotClickWidget("date", all, "notes"), "clock");
  assert.equal(resolveIdleSlotClickWidget("weather", all, "clock"), "weather");
  assert.equal(resolveIdleSlotClickWidget("battery", all, "clock"), "vitals");
  assert.equal(resolveIdleSlotClickWidget("vitals", all, "clock"), "vitals");
  assert.equal(resolveIdleSlotClickWidget("files", all, "clock"), "files");
  assert.equal(resolveIdleSlotClickWidget("inbox", all, "clock"), "inbox");
  assert.equal(resolveIdleSlotClickWidget("weather", ["clock"], "clock"), "clock");
});

test("computeWidgetSlideDirection and directional variants honor rail direction, wrap-around, and keyboard speed", () => {
  assert.equal(computeWidgetSlideDirection(0, 3, 12), 1);
  assert.equal(computeWidgetSlideDirection(5, 2, 12), -1);
  // Explicit wheel/arrow wrap-around preserves travel direction
  assert.equal(computeWidgetSlideDirection(11, 0, 12, 1), 1);
  assert.equal(computeWidgetSlideDirection(0, 11, 12, -1), -1);

  const downPtr = WIDGET_DIRECTIONAL_VARIANTS.initial({ direction: 1, input: "pointer", fluid: true });
  const upPtr = WIDGET_DIRECTIONAL_VARIANTS.initial({ direction: -1, input: "pointer", fluid: true });
  const downKey = WIDGET_DIRECTIONAL_VARIANTS.initial({ direction: 1, input: "keyboard", fluid: true });
  const instant = WIDGET_DIRECTIONAL_VARIANTS.initial({ direction: 1, input: "pointer", fluid: false });
  assert.equal(downPtr.y, 24);
  assert.equal(downPtr.scale, 0.965);
  assert.equal(upPtr.y, -24);
  assert.equal(downKey.y, 8);
  assert.equal(instant.y, 0);
  assert.equal(instant.opacity, 1);
});

test("formatFirstLaunchWelcomeMessage reflects configured hotkey or hover-only fallback", () => {
  assert.equal(
    formatFirstLaunchWelcomeMessage(),
    "Bezell is ready · Alt+Shift+N or hover"
  );
  assert.equal(
    formatFirstLaunchWelcomeMessage({ enabled: true, shortcut: "Alt+Shift+N" }),
    "Bezell is ready · Alt+Shift+N or hover"
  );
  assert.equal(
    formatFirstLaunchWelcomeMessage({ enabled: true, shortcut: "  Ctrl+Shift+Space  " }),
    "Bezell is ready · Ctrl+Shift+Space or hover"
  );
  assert.equal(
    formatFirstLaunchWelcomeMessage({ enabled: false, shortcut: "Alt+Shift+N" }),
    "Bezell is ready · Hover to open"
  );
  assert.equal(
    formatFirstLaunchWelcomeMessage({ enabled: true, shortcut: "   " }),
    "Bezell is ready · Hover to open"
  );
});

test("shouldTriggerFirstLaunchPeek triggers only on first-launch desktop mode", () => {
  assert.equal(shouldTriggerFirstLaunchPeek("desktop", false), true);
  assert.equal(shouldTriggerFirstLaunchPeek("desktop", true), false);
  assert.equal(shouldTriggerFirstLaunchPeek("simulator", false), false);
  assert.equal(shouldTriggerFirstLaunchPeek("simulator", true), false);
  assert.equal(shouldTriggerFirstLaunchPeek("unknown", false), false);
});

test("evaluateActiveEventPeek surfaces welcome peek over maximized windows but respects fullscreen", () => {
  assert.equal(
    evaluateActiveEventPeek({
      expanded: false,
      hideState: { mode: "maximized", focusAssistQuiet: true },
      settings: baseSettings,
      bannerActive: false,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: false,
      welcomePeekActive: true,
    }),
    true
  );
  assert.equal(
    evaluateActiveEventPeek({
      expanded: false,
      hideState: { mode: "fullscreen", focusAssistQuiet: false },
      settings: baseSettings,
      bannerActive: false,
      eyedropperActive: false,
      liveHud: null,
      mediaPeekActive: false,
      welcomePeekActive: true,
    }),
    false
  );
});
