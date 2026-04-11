import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        "flex h-9 w-full rounded-[3px] border border-line-strong bg-surface-raised px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-faint",
        "shadow-[inset_0_1px_0_rgba(55,53,47,0.03)]",
        "focus:outline-none focus:border-ink-muted focus:ring-1 focus:ring-ink-muted/25",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Input.displayName = "Input";
export { Input };

const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default" | "outline" | "ghost" }
>(({ className, variant = "default", ...props }, ref) => (
  <button
    className={cn(
      "inline-flex h-9 items-center justify-center rounded-[3px] px-3 text-sm font-medium transition-colors",
      "focus:outline-none focus:ring-1 focus:ring-ink-muted/40 focus:ring-offset-1 focus:ring-offset-white",
      "disabled:pointer-events-none disabled:opacity-50",
      variant === "default" &&
        "bg-ink text-white hover:bg-[#2a2824] active:bg-[#1f1d1a]",
      variant === "outline" &&
        "border border-line-strong bg-surface-raised text-ink shadow-[0_1px_0_rgba(55,53,47,0.04)] hover:bg-surface active:bg-[#ebeae8]",
      variant === "ghost" && "text-ink-muted hover:bg-black/[0.04] active:bg-black/[0.06]",
      className
    )}
    ref={ref}
    {...props}
  />
));
Button.displayName = "Button";
export { Button };
