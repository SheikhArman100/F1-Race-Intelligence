'use client';

import { ScrollArea } from "@/components/ui/scroll-area";
import { SidebarPrimaryMenu } from "./sidebar-primary-menu";

export function SidebarSecondary() {
  return (
    <div className="flex flex-col flex-1 min-w-0 bg-sidebar border-s border-border/40">
      <ScrollArea className="grow h-[calc(100vh-4rem)]">
        <SidebarPrimaryMenu />
      </ScrollArea>
    </div>
  );
}
