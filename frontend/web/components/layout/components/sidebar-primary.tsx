'use client';

import { useEffect } from 'react';
import { cn } from '@/lib/utils';
import { useLayoutStore, PrimaryNavSection } from '@/stores/layoutStore';
import {
  Compass,
  Zap,
  Clock,
  BookOpen,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { usePathname } from 'next/navigation';

interface NavRailItem {
  id: PrimaryNavSection;
  icon: typeof Compass;
  tooltip: string;
  paths: string[];
}

const railItems: NavRailItem[] = [
  {
    id: 'historical',
    icon: Compass,
    tooltip: 'Historical Explorer',
    paths: ['/', '/seasons', '/circuits', '/drivers', '/constructors'],
  },
  {
    id: 'intelligence',
    icon: Zap,
    tooltip: 'Race Intelligence',
    paths: ['/telemetry', '/strategy', '/streaming', '/replay', '/standings'],
  },
  {
    id: 'eras',
    icon: Clock,
    tooltip: 'Eras & Archive',
    paths: ['/eras'],
  },
  {
    id: 'resources',
    icon: BookOpen,
    tooltip: 'Documentation & Sources',
    paths: ['/docs'],
  },
];

export function SidebarPrimary() {
  const pathname = usePathname();
  const selectedPrimaryItem = useLayoutStore((state) => state.selectedPrimaryItem);
  const setSelectedPrimaryItem = useLayoutStore((state) => state.setSelectedPrimaryItem);

  // Sync active primary rail icon based on the current URL
  useEffect(() => {
    if (
      pathname.startsWith('/telemetry') ||
      pathname.startsWith('/strategy') ||
      pathname.startsWith('/simulator') ||
      pathname.startsWith('/replay') ||
      pathname.startsWith('/live') ||
      pathname.startsWith('/live-provider') ||
      pathname.startsWith('/live-state') ||
      pathname.startsWith('/streaming') ||
      pathname.startsWith('/observability') ||
      pathname.startsWith('/standings')
    ) {
      setSelectedPrimaryItem('intelligence');
    } else if (pathname.includes('era=')) {
      setSelectedPrimaryItem('eras');
    } else if (pathname.startsWith('/docs')) {
      setSelectedPrimaryItem('resources');
    } else if (
      pathname === '/' ||
      pathname.startsWith('/seasons') ||
      pathname.startsWith('/circuits') ||
      pathname.startsWith('/drivers') ||
      pathname.startsWith('/constructors')
    ) {
      setSelectedPrimaryItem('historical');
    }
  }, [pathname, setSelectedPrimaryItem]);

  return (
    <div className="flex flex-col items-center justify-between shrink-0 px-2 py-4 w-[64px] border-e border-border bg-muted/40">
      {/* Navigation Rail Icons */}
      <ScrollArea className="grow w-full">
        <div className="flex flex-col items-center gap-2">
          {railItems.map((item) => {
            const isActive = selectedPrimaryItem === item.id;
            const Icon = item.icon;

            return (
              <Tooltip key={item.id}>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    mode="icon"
                    onClick={() => setSelectedPrimaryItem(item.id)}
                    className={cn(
                      'size-10 rounded-xl transition-all duration-200',
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    )}
                    aria-label={item.tooltip}
                  >
                    <Icon className="size-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right" className="text-xs font-medium">
                  {item.tooltip}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
