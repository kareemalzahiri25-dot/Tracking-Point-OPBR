import { Check, X } from "lucide-react";
import type { ToastNotice } from "../../controllers/useToastController";

interface ToastViewProps {
  notice: ToastNotice | null;
}

export function ToastView({ notice }: ToastViewProps) {
  if (!notice) return null;

  const isError = notice.kind === "error";

  return (
    <div
      key={notice.id}
      role={isError ? "alert" : "status"}
      className="bottom-safe-toast fixed inset-x-4 z-[60] mx-auto flex max-w-sm items-center gap-2 rounded-full px-4 py-3 text-sm font-medium shadow-lg"
      style={
        isError
          ? { backgroundColor: "#b91c1c", color: "#ffffff" }
          : {
              backgroundColor: "var(--sidebar)",
              color: "#ffffff",
              border: "1px solid var(--sidebar-border)",
            }
      }
    >
      {isError ? (
        <X className="h-4 w-4 shrink-0" aria-hidden />
      ) : (
        <Check className="h-4 w-4 shrink-0" aria-hidden />
      )}
      <span>{notice.message}</span>
    </div>
  );
}
