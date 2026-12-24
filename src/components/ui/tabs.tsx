"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as React from "react";
import { cn } from "@/lib/utils";

export const Tabs = TabsPrimitive.Root;

export const TabsList = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof TabsPrimitive.List>>(
  function TabsList({ className, ...p }, ref) {
    return (
      <TabsPrimitive.List
        ref={ref}
        className={cn("flex gap-5 overflow-x-auto border-b border-rule md:gap-7", className)}
        {...p}
      />
    );
  },
);

export const TabsTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentProps<typeof TabsPrimitive.Trigger>
>(function TabsTrigger({ className, ...p }, ref) {
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        "relative flex shrink-0 items-center gap-2 border-b-[3px] border-transparent pb-3 pt-1 text-[0.95rem] text-ink-2 transition-colors hover:text-ink",
        "data-[state=active]:border-violet data-[state=active]:text-ink data-[state=active]:font-semibold",
        className,
      )}
      {...p}
    />
  );
});

export const TabsContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof TabsPrimitive.Content>
>(function TabsContent({ className, ...p }, ref) {
  return (
    <TabsPrimitive.Content
      ref={ref}
      className={cn("pt-6 focus-visible:outline-offset-8", className)}
      {...p}
    />
  );
});
