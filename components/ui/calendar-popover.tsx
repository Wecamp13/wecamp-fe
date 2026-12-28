"use client";

import { Popover as PopoverPrimitive } from "@base-ui/react/popover";

import { cn } from "@/lib/utils";

function Popover({ ...props }: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger({
  className,
  ...props
}: PopoverPrimitive.Trigger.Props) {
  return (
    <PopoverPrimitive.Trigger
      data-slot="popover-trigger"
      className={cn(
        "flex w-full items-center justify-start gap-2",
        "rounded-lg border border-border",
        "bg-gradient-to-b from-white to-[#fdf4f7]",
        "px-3 text-sm text-foreground",
        "shadow-[0_1px_2px_rgba(133,54,83,0.06)]",
        "outline-none transition-all duration-200",
        "hover:border-[#c77d98] hover:from-white hover:to-[#f7e6eb]",
        "focus-visible:border-[#853653]",
        "focus-visible:ring-2 focus-visible:ring-[#853653]/20",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "dark:border-border",
        "dark:bg-gradient-to-b dark:from-card dark:to-muted",
        "dark:text-foreground",
        "dark:shadow-[0_1px_2px_rgba(0,0,0,0.15)]",
        "dark:hover:border-primary",
        "dark:focus-visible:border-ring",
        "dark:focus-visible:ring-2 dark:focus-visible:ring-ring/20",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-4",
        className
      )}
      {...props}
    />
  );
}

function PopoverContent({
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  className,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<
    PopoverPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        className="isolate z-50"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          className={cn(
            "relative z-50",
            "max-h-[var(--available-height)]",
            "max-w-[var(--available-width)] overflow-y-auto",
            "rounded-lg border border-border",
            "bg-card/95 text-sm text-foreground",
            "shadow-[0_8px_24px_rgba(112,40,68,0.12)]",
            "backdrop-blur-md outline-none",
            "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
            "data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            "data-[side=bottom]:slide-in-from-top-2",
            "data-[side=top]:slide-in-from-bottom-2",
            "dark:border-border dark:bg-card/95 dark:text-foreground",
            "dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]",
            className
          )}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

function PopoverTitle({ className, ...props }: PopoverPrimitive.Title.Props) {
  return (
    <PopoverPrimitive.Title
      data-slot="popover-title"
      className={cn("text-sm font-semibold", className)}
      {...props}
    />
  );
}

export { Popover, PopoverContent, PopoverTitle, PopoverTrigger };
