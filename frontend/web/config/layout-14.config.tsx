import { MenuConfig } from "@/config/types";
import {
  Calendar,
  Compass,
  Users,
  Shield,
  Activity,
  Trophy,
  Flag,
  Globe,
  FileText,
  Clock,
  BarChart3,
  BarChart2,
  Cpu,
  Radio,
  Sliders,
} from "lucide-react";

export const MENU_SIDEBAR_MAIN: MenuConfig = [
  {
    title: 'Historical Explorer',
    children: [
      {
        title: 'Overview',
        path: '/',
        icon: Activity,
      },
      {
        title: 'Seasons (1950–Present)',
        path: '/seasons',
        icon: Calendar,
      },
      {
        title: 'Circuits & Layouts',
        path: '/circuits',
        icon: Compass,
      },
      {
        title: 'Drivers',
        path: '/drivers',
        icon: Users,
      },
      {
        title: 'Constructors',
        path: '/constructors',
        icon: Shield,
      },
    ],
  },
  {
    title: 'Race Intelligence',
    children: [
      {
        title: 'Lap & Telemetry (P6)',
        path: '/telemetry',
        icon: Activity,
      },
      {
        title: 'Tyre & Strategy (P7)',
        path: '/strategy',
        icon: Cpu,
      },
      {
        title: 'Strategy Simulator (P13)',
        path: '/simulator',
        icon: Sliders,
      },
      {
        title: 'Live Timing / Replay',
        path: '/replay',
        icon: Flag,
      },
      {
        title: 'Live Timing Tower (P11)',
        path: '/live',
        icon: Radio,
      },
      {
        title: 'Live Provider Feed (P12)',
        path: '/live-provider',
        icon: Radio,
      },
      {
        title: 'Live State & Redis (P10)',
        path: '/live-state',
        icon: Cpu,
      },
      {
        title: 'Kafka Streaming (P8)',
        path: '/streaming',
        icon: Activity,
      },
      {
        title: 'Observability (P15)',
        path: '/observability',
        icon: Activity,
      },
      {
        title: 'Standings',
        path: '/standings',
        icon: Trophy,
      },
    ],
  },
];

export const MENU_SIDEBAR_WORKSPACES: MenuConfig = [
  {
    title: 'Recent Eras',
    children: [
      {
        title: 'Turbo Hybrid Era (2014+)',
        path: '/seasons?era=turbo-hybrid',
        icon: Clock,
      },
      {
        title: 'V8 Era (2006–2013)',
        path: '/seasons?era=v8',
        icon: Clock,
      },
      {
        title: 'V10 Era (1998–2005)',
        path: '/seasons?era=v10',
        icon: Clock,
      },
    ],
  },
];

export const MENU_SIDEBAR_RESOURCES: MenuConfig = [
  {
    title: 'Resources',
    children: [
      {
        title: 'API Documentation',
        path: '/docs/api',
        icon: FileText,
      },
      {
        title: 'Jolpica-F1 Source',
        path: 'https://github.com/jolpica/jolpica-f1',
        icon: Globe,
      },
      {
        title: 'OpenF1 Source',
        path: 'https://openf1.org',
        icon: Globe,
      },
    ],
  },
];

export const MENU_TOOLBAR: MenuConfig = [
  {
    title: 'Overview',
    path: '/',
    icon: BarChart3,
  },
  {
    title: 'Circuits',
    path: '/circuits',
    icon: Compass,
  },
  {
    title: 'Intelligence',
    path: '/replay',
    icon: Cpu,
  },
];
