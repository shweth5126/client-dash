import { Lock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export function LockedFeature({ children, label = "Premium feature", testId }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div
        data-testid={testId}
        onClick={() => setOpen(true)}
        className="relative overflow-hidden group cursor-pointer rounded-2xl border border-[hsl(var(--border))] bg-white"
      >
        <div className="opacity-40 grayscale pointer-events-none select-none">
          {children}
        </div>
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center locked-overlay transition-colors">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-[hsl(var(--border))] rounded-full text-sm font-medium text-foreground shadow-soft transition-transform group-hover:scale-105">
            <Lock size={14} strokeWidth={2} />
            {label}
          </div>
          <span className="mt-3 text-xs text-[hsl(var(--text-secondary))]">
            Click to learn more
          </span>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-2xl" data-testid="locked-modal">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-honey-light flex items-center justify-center mb-3">
              <Lock size={20} className="text-honey" />
            </div>
            <DialogTitle className="text-xl">Feature locked</DialogTitle>
            <DialogDescription className="text-[hsl(var(--text-secondary))] pt-1">
              Your current package does not include access to this feature.
              Upgrade your package to unlock advanced analytics, reports and
              campaign insights.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              data-testid="locked-close"
            >
              Close
            </Button>
            <Button
              className="bg-honey hover:bg-honey-hover text-white"
              data-testid="locked-upgrade"
            >
              Upgrade package
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
