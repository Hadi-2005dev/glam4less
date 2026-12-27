"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Minus, Plus, X } from "lucide-react";

/** − 3 + : big enough for a thumb, and you can still type a number. */
export function Stepper({
  value,
  onChange,
  min = 0,
  size = "md",
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  size?: "sm" | "md";
  label?: string;
}) {
  const btn = size === "sm" ? "w-9 h-9" : "w-11 h-11";
  const [text, setText] = useState(String(value));
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setText(String(value));
  }
  return (
    <div className="inline-flex items-center rounded-full bg-secondary p-0.5 shrink-0" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className={`${btn} rounded-full flex items-center justify-center bg-card shadow-sm text-foreground active:scale-95 disabled:opacity-40`}
        aria-label="Less"
      >
        <Minus size={size === "sm" ? 15 : 18} />
      </button>
      <input
        inputMode="numeric"
        value={text}
        onChange={(e) => {
          const t = e.target.value.replace(/\D/g, "");
          setText(t);
          if (t !== "") onChange(Math.max(min, parseInt(t, 10)));
        }}
        onBlur={() => setText(String(value))}
        onFocus={(e) => e.target.select()}
        className={`${size === "sm" ? "w-9 text-[15px]" : "w-12 text-base"} bg-transparent text-center font-semibold outline-none`}
        aria-label={label ?? "Quantity"}
      />
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className={`${btn} rounded-full flex items-center justify-center bg-card shadow-sm text-foreground active:scale-95`}
        aria-label="More"
      >
        <Plus size={size === "sm" ? 15 : 18} />
      </button>
    </div>
  );
}

export function Chip({
  active,
  onClick,
  children,
  tone = "default",
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  tone?: "default" | "warn";
}) {
  const on = tone === "warn" ? "bg-amber-500 text-white border-amber-500" : "bg-foreground text-background border-foreground";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-10 px-4 rounded-full text-sm font-medium border whitespace-nowrap transition-colors shrink-0 ${
        active ? on : "bg-card text-foreground border-border active:bg-secondary"
      }`}
    >
      {children}
    </button>
  );
}

/** Full screen on a phone, a centred panel on a computer. */
export function Sheet({
  title,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <div className="fixed inset-0 z-50 bg-black/40 md:flex md:items-center md:justify-center md:p-6" role="dialog" aria-modal="true">
      <div
        className={`bg-background w-full h-[100dvh] md:h-auto md:max-h-[92vh] ${wide ? "md:max-w-3xl" : "md:max-w-xl"} md:rounded-2xl md:shadow-2xl flex flex-col overflow-hidden`}
      >
        <div className="flex items-center gap-2 px-2 h-14 border-b border-border bg-card shrink-0 pt-[env(safe-area-inset-top)] box-content">
          <button type="button" onClick={onClose} className="w-11 h-11 rounded-full flex items-center justify-center active:bg-secondary" aria-label="Close">
            <X size={22} />
          </button>
          <h2 className="font-bold text-[17px] text-foreground truncate">{title}</h2>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && (
          <div className="border-t border-border bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shrink-0">{footer}</div>
        )}
      </div>
    </div>
  );
}

export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [message, onDone]);
  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-[calc(6rem+env(safe-area-inset-bottom))] md:bottom-8 z-[60] bg-foreground text-background text-sm font-medium px-4 py-3 rounded-full shadow-lg max-w-[90vw] text-center" role="status">
      {message}
    </div>
  );
}

/** Field label + optional hint. Inputs are 16px so iPhones do not zoom in. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-semibold text-foreground mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground mt-1">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full h-12 px-4 bg-card border border-foreground/20 rounded-xl text-base text-foreground outline-none focus:border-foreground/40 focus:ring-2 focus:ring-primary/15 placeholder:text-muted-foreground/60";
