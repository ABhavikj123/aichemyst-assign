"use client";

import { useEffect, useRef } from "react";

export function useAutoscroll<T>(dependency: T) {
  const ref = useRef<HTMLDivElement | null>(null);
  const pinnedRef = useRef(true);

  useEffect(() => {
    const element = ref.current;
    if (!element || !pinnedRef.current) return;
    element.scrollTop = element.scrollHeight;
  }, [dependency]);

  function onScroll() {
    const element = ref.current;
    if (!element) return;
    pinnedRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80;
  }

  return { ref, onScroll };
}
