"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const Select = SelectPrimitive.Root;

function SelectGroup({ className, ...props }: SelectPrimitive.Group.Props) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("scroll-my-1 p-1", className)}
      {...props}
    />
  );
}

function SelectValue({ className, ...props }: SelectPrimitive.Value.Props) {
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn("flex flex-1 items-center text-left text-sm", className)}
      {...props}
    />
  );
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: SelectPrimitive.Trigger.Props & {
  size?: "sm" | "default";
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "flex w-full items-center justify-between gap-2",
        "rounded-lg border border-[#e8d2dc]",
        "bg-gradient-to-b from-white to-[#fdf4f7]",
        "px-3 text-sm text-[#291f2b]",
        "shadow-[0_1px_2px_rgba(133,54,83,0.06)]",
        "outline-none transition-all duration-200",
        "hover:border-[#c77d98] hover:from-white hover:to-[#f7e6eb]",
        "focus-visible:border-[#853653]",
        "focus-visible:ring-2 focus-visible:ring-[#853653]/20",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-[#dc4444]",
        "data-placeholder:text-[#786b75]",
        "data-[size=default]:h-11",
        "data-[size=sm]:h-9",
        "dark:border-white/15",
        "dark:bg-gradient-to-b dark:from-[#30232d] dark:to-[#251d26]",
        "dark:text-[#f7f0f3]",
        "dark:shadow-[0_1px_2px_rgba(0,0,0,0.15)]",
        "dark:hover:border-[#c47794] dark:hover:to-[#392630]",
        "dark:focus-visible:border-[#c47794]",
        "dark:focus-visible:ring-[#c47794]/20",
        "dark:data-placeholder:text-[#b6a7b1]",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-4",
        className
      )}
      {...props}
    >
      {children}

      <SelectPrimitive.Icon>
        <ChevronDownIcon className="size-4 text-[#786b75] dark:text-[#b6a7b1]" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "start",
  alignOffset = 0,
  alignItemWithTrigger = true,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "alignItemWithTrigger"
  >) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        className="isolate z-50"
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-align-trigger={alignItemWithTrigger}
          className={cn(
            "relative z-50 max-h-[var(--available-height)]",
            "min-w-[var(--anchor-width)] overflow-x-hidden overflow-y-auto",
            "rounded-lg border border-[#e8d2dc]",
            "bg-white/95 text-[#291f2b]",
            "shadow-[0_8px_24px_rgba(112,40,68,0.12)]",
            "backdrop-blur-md outline-none",
            "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
            "data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            "dark:border-white/10 dark:bg-[#251d26]/95 dark:text-[#f7f0f3]",
            "dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]",
            className
          )}
          {...props}
        >
          <SelectScrollUpButton />

          <SelectPrimitive.List className="p-1">
            {children}
          </SelectPrimitive.List>

          <SelectScrollDownButton />
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

function SelectLabel({
  className,
  ...props
}: SelectPrimitive.GroupLabel.Props) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      className={cn(
        "px-2 py-1.5 text-xs font-medium text-[#786b75]",
        "dark:text-[#b6a7b1]",
        className
      )}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  ...props
}: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-default items-center gap-2",
        "rounded-md px-2 py-2 pr-8",
        "text-sm text-[#291f2b] outline-none",
        "select-none transition-colors duration-150",
        "hover:bg-[#f7e6eb] hover:text-[#702844]",
        "focus:bg-[#f7e6eb] focus:text-[#702844]",
        "data-disabled:pointer-events-none data-disabled:opacity-50",
        "dark:text-[#f7f0f3]",
        "dark:hover:bg-[#392630] dark:hover:text-[#f3dce5]",
        "dark:focus:bg-[#392630] dark:focus:text-[#f3dce5]",
        "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      <SelectPrimitive.ItemText className="flex flex-1 items-center gap-2 whitespace-nowrap">
        {children}
      </SelectPrimitive.ItemText>

      <SelectPrimitive.ItemIndicator
        render={
          <span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center text-[#853653] dark:text-[#c47794]" />
        }
      >
        <CheckIcon className="size-4" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({
  className,
  ...props
}: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn(
        "pointer-events-none -mx-1 my-1 h-px",
        "bg-gradient-to-r from-transparent via-[#e8d2dc] to-transparent",
        "dark:via-white/10",
        className
      )}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      className={cn(
        "top-0 z-10 flex w-full cursor-default items-center justify-center",
        "bg-white py-1 dark:bg-[#251d26]",
        "[&_svg]:size-4",
        className
      )}
      {...props}
    >
      <ChevronUpIcon />
    </SelectPrimitive.ScrollUpArrow>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      className={cn(
        "bottom-0 z-10 flex w-full cursor-default items-center justify-center",
        "bg-white py-1 dark:bg-[#251d26]",
        "[&_svg]:size-4",
        className
      )}
      {...props}
    >
      <ChevronDownIcon />
    </SelectPrimitive.ScrollDownArrow>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
