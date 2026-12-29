import { useCallback, useEffect, useState } from "react";

export type ToastKind = "success" | "error";

export interface ToastNotice {
  id: number;
  message: string;
  kind: ToastKind;
}

export function useToastController(durationMs = 3400) {
  const [notice, setNotice] = useState<ToastNotice | null>(null);

  const showNotice = useCallback(
    (message: string, kind: ToastKind = "success") => {
      setNotice({ id: Date.now(), message, kind });
    },
    [],
  );

  const clearNotice = useCallback(() => {
    setNotice(null);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), durationMs);
    return () => window.clearTimeout(timer);
  }, [notice, durationMs]);

  return { notice, showNotice, clearNotice };
}
