import type { Transition } from "framer-motion";

/**
 * Tactile Elastic (GSAP back.out(1.4)-inspired) high-framerate (60-360Hz+)
 * spring physics for Bezell.
 *
 * Design principles:
 * - Asymmetric open vs close: opening/expanding uses an underdamped spring
 *   (zeta ~0.65, ~6% lively overshoot, ~320ms settle), while collapsing uses a
 *   tighter high-damping snap (zeta ~0.90) so closing feels decisive.
 * - Zero software-composited filter: blur() or lingering fractional scale() on
 *   transparent WebView2 surfaces so text stays razor-sharp at 125-175% DPI.
 */
export const LIQUID_EXPAND_SPRING: Transition = {
  type: "spring",
  stiffness: 430,
  damping: 24,
  mass: 0.78,
  restDelta: 0.25,
  restSpeed: 10,
};

/** Decisive, near-critically-damped tuck-in when collapsing the island. */
export const LIQUID_COLLAPSE_SPRING: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 35,
  mass: 0.72,
  restDelta: 0.3,
  restSpeed: 12,
};

/** Zero-overshoot crisp spring when user disables bouncy elastic animations. */
export const LIQUID_CRISP_SPRING: Transition = {
  type: "spring",
  stiffness: 560,
  damping: 42,
  mass: 0.7,
  restDelta: 0.35,
  restSpeed: 14,
};

/** Lively elastic pop for Notch <-> Floating snaps, Live HUDs, and edge reveals. */
export const LIQUID_BOUNCE_SPRING: Transition = {
  type: "spring",
  stiffness: 470,
  damping: 25,
  mass: 0.72,
  restDelta: 0.25,
  restSpeed: 10,
};

/** Responsive magnetic pull & release for cursor-near-edge anticipation bumps. */
export const LIQUID_PROXIMITY_SPRING: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 28,
  mass: 0.65,
  restDelta: 0.2,
  restSpeed: 10,
};

/** Default island morph spring (kept exported for compatibility). */
export const LIQUID_ISLAND_SPRING: Transition = LIQUID_EXPAND_SPRING;

export const LIQUID_PILL_SPRING: Transition = {
  type: "spring",
  stiffness: 490,
  damping: 26,
  mass: 0.7,
  restDelta: 0.25,
  restSpeed: 10,
};

export const LIQUID_GENTLE_SPRING: Transition = {
  type: "spring",
  stiffness: 350,
  damping: 26,
  mass: 0.84,
  restDelta: 0.3,
  restSpeed: 10,
};

/** Silky directional slide spring for pointer/wheel widget section switches. */
export const WIDGET_SWITCH_SPRING: Transition = {
  type: "spring",
  stiffness: 440,
  damping: 29,
  mass: 0.7,
  restDelta: 0.3,
  restSpeed: 10,
};

/** Snappy spring for gliding dot-rail and sidebar active indicators. */
export const RAIL_CAPSULE_SPRING: Transition = {
  type: "spring",
  stiffness: 540,
  damping: 30,
  mass: 0.64,
  restDelta: 0.2,
  restSpeed: 10,
};

export const EASE_OUT_QUINT = [0.22, 1, 0.36, 1] as const;

export interface IslandShellSpringInput {
  expanded: boolean;
  wasExpanded: boolean;
  shapeChanged: boolean;
  hasLiveOverlay: boolean;
  proximityActive: boolean;
  bouncy?: boolean;
}

/**
 * Selects asymmetric spring physics for the island shell container so opening,
 * shape-morphing, and HUD pops feel bouncy while collapsing snaps cleanly.
 */
export function selectIslandShellSpring(input: IslandShellSpringInput): Transition {
  if (input.bouncy === false) {
    return LIQUID_CRISP_SPRING;
  }
  if (input.shapeChanged) {
    return LIQUID_BOUNCE_SPRING;
  }
  if (input.expanded && !input.wasExpanded) {
    return LIQUID_EXPAND_SPRING;
  }
  if (!input.expanded && input.wasExpanded) {
    return LIQUID_COLLAPSE_SPRING;
  }
  if (input.hasLiveOverlay) {
    return LIQUID_BOUNCE_SPRING;
  }
  if (input.proximityActive) {
    return LIQUID_PROXIMITY_SPRING;
  }
  return LIQUID_EXPAND_SPRING;
}

export interface WidgetSlideCustom {
  direction: -1 | 1;
  input: "pointer" | "keyboard";
  fluid?: boolean;
}

/**
 * Computes vertical travel direction (+1 = moving down the rail, -1 = moving up)
 * while respecting explicit wheel/arrow wrap-around intent.
 */
export function computeWidgetSlideDirection(
  prevIndex: number,
  nextIndex: number,
  total: number,
  explicitDir?: -1 | 1
): -1 | 1 {
  if (explicitDir === 1 || explicitDir === -1) {
    return explicitDir;
  }
  if (prevIndex < 0 || nextIndex < 0 || prevIndex === nextIndex || total <= 1) {
    return 1;
  }
  return nextIndex > prevIndex ? 1 : -1;
}

/**
 * Demotes Framer Motion's GPU compositor layer back to `transform: none` once
 * translation and scale settle near identity, preventing Chromium/WebView2 from
 * locking a bilinearly blurred subpixel texture at fractional Windows DPI scales.
 */
export function crispTransformTemplate(
  latest: {
    x?: string | number;
    y?: string | number;
    scale?: string | number;
    scaleX?: string | number;
    scaleY?: string | number;
  },
  generated: string
): string {
  const nx =
    typeof latest.x === "number"
      ? latest.x
      : Number.parseFloat(String(latest.x ?? 0)) || 0;
  const ny =
    typeof latest.y === "number"
      ? latest.y
      : Number.parseFloat(String(latest.y ?? 0)) || 0;
  const parseScale = (v: string | number | undefined): number => {
    if (v === undefined) return 1;
    const parsed = typeof v === "number" ? v : Number.parseFloat(String(v));
    return Number.isFinite(parsed) ? parsed : 1;
  };
  const s = parseScale(latest.scale);
  const sx = parseScale(latest.scaleX);
  const sy = parseScale(latest.scaleY);

  if (
    Math.abs(nx) < 0.25 &&
    Math.abs(ny) < 0.25 &&
    Math.abs(s - 1) < 0.002 &&
    Math.abs(sx - 1) < 0.002 &&
    Math.abs(sy - 1) < 0.002
  ) {
    return "none";
  }
  return generated;
}

/** Choreographed GSAP-like interior reveal when the island blooms open. */
export const EXPANDED_SHELL_VARIANTS = {
  initial: (edge: "top" | "bottom" | "left" | "right" = "top") => ({
    opacity: 0,
    x: edge === "left" ? -8 : edge === "right" ? 8 : 0,
    y: edge === "bottom" ? 8 : edge === "top" ? -8 : 0,
  }),
  animate: {
    opacity: 1,
    x: 0,
    y: 0,
    transition: {
      x: { ...LIQUID_BOUNCE_SPRING, delay: 0.025 },
      y: { ...LIQUID_BOUNCE_SPRING, delay: 0.025 },
      opacity: { duration: 0.16, delay: 0.02, ease: EASE_OUT_QUINT },
    },
  },
  exit: (edge: "top" | "bottom" | "left" | "right" = "top") => ({
    opacity: 0,
    x: edge === "left" ? -4 : edge === "right" ? 4 : 0,
    y: edge === "bottom" ? 4 : edge === "top" ? -4 : 0,
    transition: {
      duration: 0.1,
      ease: EASE_OUT_QUINT,
    },
  }),
};

/** Subtle staggered glide for the right widget dot rail on island open. */
export const RAIL_ENTRANCE_VARIANTS = {
  initial: {
    opacity: 0,
    x: 5,
  },
  animate: {
    opacity: 1,
    x: 0,
    transition: {
      x: { ...RAIL_CAPSULE_SPRING, delay: 0.045 },
      opacity: { duration: 0.16, delay: 0.04, ease: EASE_OUT_QUINT },
    },
  },
  exit: {
    opacity: 0,
    x: 3,
    transition: { duration: 0.08, ease: EASE_OUT_QUINT },
  },
};

export const WIDGET_DIRECTIONAL_VARIANTS = {
  initial: (
    custom: WidgetSlideCustom = { direction: 1, input: "pointer", fluid: true }
  ) => {
    if (custom.fluid === false) {
      return { opacity: 1, y: 0, scale: 1 };
    }
    if (custom.input === "keyboard") {
      return { opacity: 0, y: custom.direction * 8, scale: 1 };
    }
    return {
      opacity: 0,
      y: custom.direction * 24,
      scale: 0.965,
    };
  },
  animate: (
    custom: WidgetSlideCustom = { direction: 1, input: "pointer", fluid: true }
  ) => {
    if (custom.fluid === false) {
      return {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: 0.01 },
      };
    }
    return {
      opacity: 1,
      y: 0,
      scale: 1,
      transition:
        custom.input === "keyboard"
          ? {
              duration: 0.085,
              ease: EASE_OUT_QUINT,
            }
          : {
              y: WIDGET_SWITCH_SPRING,
              scale: {
                duration: 0.24,
                ease: EASE_OUT_QUINT,
              },
              opacity: {
                duration: 0.22,
                ease: EASE_OUT_QUINT,
              },
            },
    };
  },
  exit: (
    custom: WidgetSlideCustom = { direction: 1, input: "pointer", fluid: true }
  ) => {
    if (custom.fluid === false) {
      return {
        opacity: 0,
        y: 0,
        scale: 1,
        transition: { duration: 0.01 },
      };
    }
    if (custom.input === "keyboard") {
      return {
        opacity: 0,
        y: -custom.direction * 6,
        scale: 1,
        transition: {
          duration: 0.07,
          ease: EASE_OUT_QUINT,
        },
      };
    }
    return {
      opacity: 0,
      y: -custom.direction * 18,
      scale: 0.97,
      transition: {
        duration: 0.16,
        ease: EASE_OUT_QUINT,
      },
    };
  },
};

export const CLOCK_CITY_VARIANTS = {
  initial: (direction: -1 | 1 = 1) => ({
    opacity: 0,
    y: direction * 8,
  }),
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.17,
      ease: EASE_OUT_QUINT,
    },
  },
  exit: (direction: -1 | 1 = 1) => ({
    opacity: 0,
    y: -direction * 6,
    transition: {
      duration: 0.11,
      ease: EASE_OUT_QUINT,
    },
  }),
};

export const SETTINGS_SECTION_VARIANTS = {
  initial: (direction: -1 | 1 = 1) => ({
    opacity: 0,
    y: direction * 10,
  }),
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.17,
      ease: EASE_OUT_QUINT,
    },
  },
  exit: (direction: -1 | 1 = 1) => ({
    opacity: 0,
    y: -direction * 6,
    transition: {
      duration: 0.11,
      ease: EASE_OUT_QUINT,
    },
  }),
};

export const WIDGET_MORPH_VARIANTS = {
  initial: {
    opacity: 0,
    y: 4,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.18,
      ease: EASE_OUT_QUINT,
    },
  },
  exit: {
    opacity: 0,
    y: -3,
    transition: {
      duration: 0.12,
      ease: EASE_OUT_QUINT,
    },
  },
};

export const BANNER_PEEK_VARIANTS = {
  initial: {
    opacity: 0,
    y: -5,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: LIQUID_PILL_SPRING,
  },
  exit: {
    opacity: 0,
    y: -3,
    transition: { duration: 0.11, ease: EASE_OUT_QUINT },
  },
};
