"use client";

import { useDeferredValue } from "react";
import type { JsonValue } from "@/lib/protocol/types";

export function useDeferredJson<T extends JsonValue>(value: T): T {
  return useDeferredValue(value);
}
