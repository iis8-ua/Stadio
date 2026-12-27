import { useCallback, useEffect, useRef } from "react";

interface IdleTimerOptions {

  timeoutMs: number;

  warnMs: number;

  onWarn?: () => void;

  onTimeout: () => void;
  enabled?: boolean;
}

const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "wheel"] as const;

export function useIdleTimer({ timeoutMs, warnMs, onWarn, onTimeout, enabled = true }: IdleTimerOptions) {
  const warnRef = useRef(onWarn);
  const timeoutRef = useRef(onTimeout);
  const timers = useRef<{ warn?: number; out?: number }>({});

  useEffect(() => {
    warnRef.current = onWarn;
    timeoutRef.current = onTimeout;
  }, [onWarn, onTimeout]);

  const clear = useCallback(() => {
    if (timers.current.warn) window.clearTimeout(timers.current.warn);
    if (timers.current.out) window.clearTimeout(timers.current.out);
    timers.current = {};
  }, []);

  const reset = useCallback(() => {
    clear();
    if (!enabled) return;
    timers.current.warn = window.setTimeout(() => warnRef.current?.(), Math.max(0, timeoutMs - warnMs));
    timers.current.out = window.setTimeout(() => timeoutRef.current(), timeoutMs);
  }, [clear, enabled, timeoutMs, warnMs]);

  useEffect(() => {
    reset();
    const handler = () => reset();
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, handler, { passive: true }));
    return () => {
      clear();
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, handler));
    };
  }, [reset, clear]);

  return reset;
}
