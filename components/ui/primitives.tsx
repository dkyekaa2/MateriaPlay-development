"use client";

import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-950/50 hover:from-violet-500 hover:to-purple-500",
        gold:
          "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-semibold shadow-lg shadow-amber-950/40 hover:from-amber-400 hover:to-yellow-400",
        secondary:
          "bg-slate-800/90 text-slate-100 border border-slate-700/80 hover:bg-slate-700/80",
        outline:
          "border border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800/60 hover:text-white",
        ghost: "text-slate-300 hover:bg-slate-800/60 hover:text-white",
        danger: "bg-rose-600/90 text-white hover:bg-rose-500",
      },
      size: {
        sm: "h-8 px-3 text-xs rounded-lg",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-base",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  ),
);
Button.displayName = "Button";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-800/90 bg-[#0f162e]/90 backdrop-blur-sm shadow-xl shadow-black/25",
        className,
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "default" | "purple" | "gold" | "emerald" | "rose" | "sky";
}) {
  const tones = {
    default: "bg-slate-800 text-slate-300 border-slate-700",
    purple: "bg-violet-950/80 text-violet-300 border-violet-700/60",
    gold: "bg-amber-950/80 text-amber-300 border-amber-600/60",
    emerald: "bg-emerald-950/80 text-emerald-300 border-emerald-700/60",
    rose: "bg-rose-950/80 text-rose-300 border-rose-700/60",
    sky: "bg-sky-950/80 text-sky-300 border-sky-700/60",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full rounded-xl border border-slate-700/80 bg-slate-900/80 p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "h-10 w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 text-sm text-slate-100 focus:border-violet-500 focus:outline-none",
        className,
      )}
      {...props}
    />
  ),
);
Select.displayName = "Select";

export function ProgressBar({
  value,
  max = 100,
  tone = "purple",
  className,
}: {
  value: number;
  max?: number;
  tone?: "purple" | "gold" | "emerald" | "rose" | "sky";
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  const colors = {
    purple: "from-violet-500 to-purple-400",
    gold: "from-amber-500 to-yellow-400",
    emerald: "from-emerald-500 to-teal-400",
    rose: "from-rose-500 to-pink-400",
    sky: "from-sky-500 to-cyan-400",
  };
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={max}
      className={cn("h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90", className)}
    >
      <div
        className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-300", colors[tone])}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
