import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const button = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background,color,transform,border-color] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-ink text-white hover:bg-violet",
        outline: "border border-ink/80 text-ink hover:bg-ink hover:text-white",
        ghost: "text-ink-2 hover:text-ink hover:bg-paper-2",
        link: "text-ink underline underline-offset-4 decoration-rule hover:decoration-violet",
      },
      size: {
        md: "h-11 px-5 text-[0.95rem] rounded-[4px]",
        sm: "h-8 px-3 text-[0.82rem] rounded-[4px]",
        icon: "h-8 w-8 rounded-[4px]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof button> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, type = "button", ...props },
  ref,
) {
  return <button ref={ref} type={type} className={cn(button({ variant, size }), className)} {...props} />;
});
