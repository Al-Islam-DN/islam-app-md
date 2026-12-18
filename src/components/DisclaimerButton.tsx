import { useState } from "react";
import { Info, X } from "lucide-react";

export function DisclaimerButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`rounded-full border border-primary/50 px-3 py-1 text-[11px] font-bold text-primary ${className}`}
      >
        ℹ️ Disclaimer
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-background/80 p-4 backdrop-blur"
          role="dialog"
          aria-modal="true"
          aria-label="Disclaimer"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-primary/40 bg-card p-6 text-center shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-2xl text-primary">
                <Info size={22} /> Disclaimer
              </h2>
              <button type="button" aria-label="Close disclaimer" onClick={() => setOpen(false)} className="text-muted-foreground">
                <X size={20} />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-foreground">
              Disclaimer: Not A Business Order. No Clients Had Ordered This Or Requested For An Athan App. Thank You For Understanding
            </p>
            <p className="mt-4 text-xs font-bold tracking-[0.2em] text-primary">Made By Al-Islam MD</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-5 w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground hover:opacity-90"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
