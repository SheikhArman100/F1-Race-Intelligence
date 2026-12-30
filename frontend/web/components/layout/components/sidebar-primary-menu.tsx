'use client';

import { useCallback } from "react";
import {
  MENU_SIDEBAR_MAIN,
  MENU_SIDEBAR_WORKSPACES,
  MENU_SIDEBAR_RESOURCES,
} from "@/config/layout-14.config";
import {
  AccordionMenu,
  AccordionMenuGroup,
  AccordionMenuItem,
  AccordionMenuLabel,
} from '@/components/ui/accordion-menu';
import { Badge } from '@/components/ui/badge';
import { usePathname } from 'next/navigation';
import { useLayoutStore } from '@/stores/layoutStore';
import Link from 'next/link';

export function SidebarPrimaryMenu() {
  const pathname = usePathname();
  const selectedPrimaryItem = useLayoutStore((state) => state.selectedPrimaryItem);

  const matchPath = useCallback(
    (path: string): boolean => {
      if (path === '/') return pathname === '/';
      return pathname.startsWith(path);
    },
    [pathname],
  );

  // Choose content based on the selected primary rail section
  let menuGroups = MENU_SIDEBAR_MAIN;
  if (selectedPrimaryItem === 'historical') {
    menuGroups = [MENU_SIDEBAR_MAIN[0]];
  } else if (selectedPrimaryItem === 'intelligence') {
    menuGroups = [MENU_SIDEBAR_MAIN[1]];
  } else if (selectedPrimaryItem === 'eras') {
    menuGroups = MENU_SIDEBAR_WORKSPACES;
  } else if (selectedPrimaryItem === 'resources') {
    menuGroups = MENU_SIDEBAR_RESOURCES;
  }

  return (
    <AccordionMenu
      selectedValue={pathname}
      matchPath={matchPath}
      type="multiple"
      className="space-y-6 px-3 py-4"
      classNames={{
        label: 'text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2',
        item: 'h-9 px-3 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary rounded-lg transition-colors',
        group: 'space-y-1',
      }}
    >
      {menuGroups.map((group, gIdx) => (
        <AccordionMenuGroup key={gIdx}>
          <AccordionMenuLabel>{group.title}</AccordionMenuLabel>
          {group.children?.map((child, cIdx) => {
            const Icon = child.icon;
            const isExternal = child.path?.startsWith('http');

            return (
              <AccordionMenuItem key={cIdx} value={child.path || '#'}>
                {isExternal ? (
                  <a
                    href={child.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 w-full"
                  >
                    {Icon && <Icon className="size-4 shrink-0" />}
                    <span className="truncate">{child.title}</span>
                  </a>
                ) : (
                  <Link href={child.path || '#'} className="flex items-center gap-2.5 w-full">
                    {Icon && <Icon className="size-4 shrink-0" />}
                    <span className="truncate">{child.title}</span>
                    {child.badge && (
                      <Badge size="sm" variant="outline" className="ms-auto text-[10px] py-0 px-1.5">
                        {child.badge}
                      </Badge>
                    )}
                  </Link>
                )}
              </AccordionMenuItem>
            );
          })}
        </AccordionMenuGroup>
      ))}
    </AccordionMenu>
  );
}
