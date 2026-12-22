import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "cn";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-lg border border-input bg-gradient-to-b from-white to-[#fdf4f7] px-2.5 py-1 text-sm text-foreground shadow-[0_1px_2px_rgba(133,54,83,0.06)] transition-all duration-200 outline-none",
        "hover:border-[#c77d98] hover:from-white hover:to-[#f7e6eb]",
        "focus-visible:border-[#853653] focus-visible:ring-2 focus-visible:ring-[#853653]/20",
        "placeholder:text-[#786b75]",
        "file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20",
        "md:text-sm",
        "dark:border-border dark:bg-gradient-to-b dark:from-card dark:to-muted dark:text-foreground dark:shadow-[0_1px_2px_rgba(0,0,0,0.15)]",
        "dark:hover:border-primary dark:hover:from-card dark:hover:to-secondary",
        "dark:focus-visible:border-ring dark:focus-visible:ring-ring/20",
        "dark:placeholder:text-muted-foreground dark:disabled:bg-input/80",
        "dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  );
}

export { Input };
