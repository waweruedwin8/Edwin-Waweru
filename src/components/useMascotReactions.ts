import { useEffect, type RefObject } from "react";

const REACTION_TARGET = "[data-mascot-react]";
const IDLE_AFTER = 1_500;
const IDLE_REPEAT = 3_200;
const WINK_TIME = 350;
const HAPPY_DISTANCE = 22;
const NEAR_DISTANCE = 88;
const LOVE_TIME = 900;
const TEARY_TIME = 2_600;
const BLINK_TIME = 125;
const BLINK_GAP_MIN = 3_000;
const BLINK_GAP_MAX = 6_000;

type Point = { x: number; y: number };
type Mood = "calm" | "curious" | "happy";

const IDLE_GLANCES: readonly Point[] = [
  { x: 0.38, y: -0.16 },
  { x: -0.3, y: 0.12 },
  { x: 0.12, y: 0.2 },
];

function markedTarget(target: EventTarget | null) {
  return target instanceof Element ? target.closest(REACTION_TARGET) : null;
}

function keyboardTarget() {
  const focused = document.activeElement;
  return focused?.matches(":focus-visible") ? markedTarget(focused) : null;
}

function distanceToBounds(point: Point, bounds: DOMRect) {
  const dx = Math.max(bounds.left - point.x, point.x - bounds.right, 0);
  const dy = Math.max(bounds.top - point.y, point.y - bounds.bottom, 0);
  return Math.hypot(dx, dy);
}

export function useMascotReactions(
  buttonRef: RefObject<HTMLButtonElement | null>,
) {
  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;
    const mascot = button;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const viewport = window.visualViewport;
    let mascotBounds: DOMRect | null = null;
    let targets = new Map<Element, DOMRect>();
    let pointer: Point | null = null;
    let hover: Element | null = null;
    let reaction: Element | null = null;
    let frame: number | undefined;
    let idleTimer: number | undefined;
    let winkTimer: number | undefined;
    let blinkTimer: number | undefined;
    let loveTimer: number | undefined;
    let tearyTimer: number | undefined;
    let lastActivity = performance.now();
    let layoutDirty = true;
    let idleIndex = 0;
    let idling = false;
    let currentMood: Mood = "calm";

    function expression(mood: Mood, x = 0, y = 0) {
      currentMood = mood;
      if (mascot.dataset["mood"] !== mood) mascot.dataset["mood"] = mood;
      const styles = mascot.style;
      const horizontal = x.toFixed(2);
      const vertical = y.toFixed(2);
      if (styles.getPropertyValue("--gaze-x") !== horizontal) {
        styles.setProperty("--gaze-x", horizontal);
      }
      if (styles.getPropertyValue("--gaze-y") !== vertical) {
        styles.setProperty("--gaze-y", vertical);
      }
    }

    function measure() {
      layoutDirty = false;
      const left = viewport?.offsetLeft ?? 0;
      const top = viewport?.offsetTop ?? 0;
      const right = left + (viewport?.width ?? window.innerWidth);
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const visible = (bounds: DOMRect) =>
        bounds.width > 0 &&
        bounds.height > 0 &&
        bounds.right > left &&
        bounds.left < right &&
        bounds.bottom > top &&
        bounds.top < bottom;

      const bounds = mascot.getBoundingClientRect();
      mascotBounds = visible(bounds) ? bounds : null;
      targets = new Map();
      if (!mascotBounds) return;

      for (const target of document.querySelectorAll(REACTION_TARGET)) {
        if (target.closest("[hidden],[inert],[aria-hidden='true']")) continue;
        const targetBounds = target.getBoundingClientRect();
        if (
          visible(targetBounds) &&
          getComputedStyle(target).visibility === "visible"
        ) {
          targets.set(target, targetBounds);
        }
      }
    }

    function stopIdle() {
      window.clearTimeout(idleTimer);
      idleTimer = undefined;
    }

    function scheduleIdle(delay = IDLE_AFTER) {
      if (
        idleTimer !== undefined ||
        !mascotBounds ||
        motion.matches ||
        document.hidden
      )
        return;
      idleTimer = window.setTimeout(glance, delay);
    }

    function glance() {
      idleTimer = undefined;
      const remaining = IDLE_AFTER - (performance.now() - lastActivity);
      if (remaining > 0) {
        scheduleIdle(remaining);
        return;
      }
      idling = true;
      if (!keyboardTarget()) {
        const position = IDLE_GLANCES[idleIndex % IDLE_GLANCES.length];
        idleIndex += 1;
        if (position) expression(currentMood, position.x, position.y);
      }
      scheduleIdle(IDLE_REPEAT);
    }

    function setFlag(name: "blinking" | "love" | "teary", on: boolean) {
      if (on) mascot.dataset[name] = "true";
      else delete mascot.dataset[name];
    }

    function clearBlink() {
      window.clearTimeout(blinkTimer);
      blinkTimer = undefined;
      setFlag("blinking", false);
    }

    function clearLove() {
      window.clearTimeout(loveTimer);
      loveTimer = undefined;
      setFlag("love", false);
    }

    function clearTeary() {
      window.clearTimeout(tearyTimer);
      tearyTimer = undefined;
      setFlag("teary", false);
    }

    function showLove() {
      if (mascot.dataset["blinking"]) clearBlink();
      clearLove();
      setFlag("love", true);
      loveTimer = window.setTimeout(clearLove, LOVE_TIME);
    }

    function showTeary() {
      if (mascot.dataset["blinking"]) clearBlink();
      clearTeary();
      setFlag("teary", true);
      tearyTimer = window.setTimeout(clearTeary, TEARY_TIME);
    }

    function scheduleBlink(delay?: number) {
      if (
        blinkTimer !== undefined ||
        !mascotBounds ||
        motion.matches ||
        document.hidden
      )
        return;
      const wait =
        delay ??
        BLINK_GAP_MIN + Math.random() * (BLINK_GAP_MAX - BLINK_GAP_MIN);
      blinkTimer = window.setTimeout(() => {
        blinkTimer = undefined;
        if (!mascotBounds || motion.matches || document.hidden) return;
        if (
          mascot.dataset["wink"] ||
          mascot.dataset["love"] ||
          mascot.dataset["teary"]
        ) {
          scheduleBlink(450);
          return;
        }
        setFlag("blinking", true);
        blinkTimer = window.setTimeout(() => {
          clearBlink();
          scheduleBlink();
        }, BLINK_TIME);
      }, wait);
    }

    function paint() {
      frame = undefined;
      if (layoutDirty) measure();
      if (!mascotBounds) {
        stopIdle();
        clearBlink();
        expression("calm");
        return;
      }

      const engaged = reaction ?? keyboardTarget();
      const engagedBounds = engaged && targets.get(engaged);
      let distance = Infinity;
      if (pointer) {
        for (const bounds of targets.values()) {
          distance = Math.min(distance, distanceToBounds(pointer, bounds));
          if (distance <= HAPPY_DISTANCE) break;
        }
      }
      const directHover = hover && targets.has(hover);
      const mood =
        engagedBounds ||
        (motion.matches && directHover) ||
        distance <= HAPPY_DISTANCE
          ? "happy"
          : distance <= NEAR_DISTANCE
            ? "curious"
            : "calm";
      const look = engagedBounds
        ? {
            x: engagedBounds.x + engagedBounds.width / 2,
            y: engagedBounds.y + engagedBounds.height / 2,
          }
        : pointer;

      if (look && !motion.matches) {
        const x = look.x - (mascotBounds.x + mascotBounds.width / 2);
        const y = look.y - (mascotBounds.y + mascotBounds.height / 2);
        const scale = Math.max(130, Math.hypot(x, y));
        expression(mood, x / scale, y / scale);
      } else {
        expression(mood);
      }
      scheduleIdle();
      scheduleBlink();
    }

    function queuePaint() {
      if (frame === undefined && !document.hidden)
        frame = window.requestAnimationFrame(paint);
    }

    function activity() {
      lastActivity = performance.now();
      if (idling) stopIdle();
      idling = false;
      queuePaint();
    }

    function layoutChanged() {
      layoutDirty = true;
      queuePaint();
    }

    function move(event: PointerEvent) {
      if (motion.matches || event.pointerType === "touch") return;
      pointer = { x: event.clientX, y: event.clientY };
      activity();
    }

    function enter(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      const target = markedTarget(event.target);
      if (target === hover) return;
      hover = target;
      if (!motion.matches) pointer = { x: event.clientX, y: event.clientY };
      if (target) react(target);
      activity();
    }

    function leave(event: PointerEvent) {
      if (event.relatedTarget) return;
      // Pointer left through the top edge: likely heading for the tab strip / close button.
      if (event.clientY <= 0) showTeary();
      hover = null;
      pointer = null;
      activity();
    }

    function clearReaction() {
      window.clearTimeout(winkTimer);
      winkTimer = undefined;
      reaction = null;
      delete mascot.dataset["wink"];
    }

    function react(target: Element) {
      if (reaction === target) return;
      if (mascot.dataset["blinking"]) clearBlink();
      clearReaction();
      reaction = target;
      if (!motion.matches) mascot.dataset["wink"] = "true";
      winkTimer = window.setTimeout(() => {
        clearReaction();
        queuePaint();
      }, WINK_TIME);
      activity();
    }

    function press(event: PointerEvent) {
      const target = markedTarget(event.target);
      if (event.button === 0 && target) {
        if (event.pointerType === "touch") pointer = null;
        react(target);
      }
    }

    function clicked(event: MouseEvent) {
      if (event.button !== 0 || !markedTarget(event.target)) return;
      clearReaction();
      showLove();
      activity();
    }

    function tearyOnExit() {
      showTeary();
    }

    function focus() {
      const target = keyboardTarget();
      if (target) react(target);
      activity();
    }

    function resetMotion() {
      window.cancelAnimationFrame(frame ?? 0);
      frame = undefined;
      stopIdle();
      clearReaction();
      clearBlink();
      clearLove();
      pointer = null;
      hover = null;
      layoutDirty = true;
      expression("calm");
      activity();
    }

    function visibilityChanged() {
      if (document.hidden) showTeary();
      resetMotion();
    }

    const resize =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(layoutChanged);
    resize?.observe(mascot);
    for (const target of document.querySelectorAll(REACTION_TARGET))
      resize?.observe(target);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", enter, { passive: true });
    window.addEventListener("pointerout", leave, { passive: true });
    window.addEventListener("pointerdown", press, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", layoutChanged, { passive: true });
    document.addEventListener("scroll", layoutChanged, {
      capture: true,
      passive: true,
    });
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", activity);
    document.addEventListener("click", clicked);
    document.addEventListener("visibilitychange", visibilityChanged);
    window.addEventListener("beforeunload", tearyOnExit);
    window.addEventListener("pagehide", tearyOnExit);
    motion.addEventListener("change", resetMotion);
    viewport?.addEventListener("resize", layoutChanged);
    viewport?.addEventListener("scroll", layoutChanged);
    queuePaint();

    return () => {
      window.cancelAnimationFrame(frame ?? 0);
      stopIdle();
      clearReaction();
      clearBlink();
      clearLove();
      clearTeary();
      resize?.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", enter);
      window.removeEventListener("pointerout", leave);
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("resize", layoutChanged);
      document.removeEventListener("scroll", layoutChanged, true);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", activity);
      document.removeEventListener("click", clicked);
      document.removeEventListener("visibilitychange", visibilityChanged);
      window.removeEventListener("beforeunload", tearyOnExit);
      window.removeEventListener("pagehide", tearyOnExit);
      motion.removeEventListener("change", resetMotion);
      viewport?.removeEventListener("resize", layoutChanged);
      viewport?.removeEventListener("scroll", layoutChanged);
      mascot.style.removeProperty("--gaze-x");
      mascot.style.removeProperty("--gaze-y");
      mascot.dataset["mood"] = "calm";
    };
  }, [buttonRef]);
}
