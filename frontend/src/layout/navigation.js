import {
  Bot,
  CalendarClock,
  ClipboardList,
  CloudSun,
  Droplets,
  Gauge,
  Inbox,
  LayoutDashboard,
  ListOrdered,
  MapPin,
  Receipt,
  Settings,
  Sprout,
  Users,
} from 'lucide-react';

/**
 * Navigation for each role – the single source of truth.
 * The sidebar, the top-bar breadcrumb and the global search all read from here.
 */

const SETTINGS = { path: '/settings', label: 'Profile & Settings', icon: Settings, keywords: 'profile account preferences theme password' };

export const NAV_BY_ROLE = {
  farmer: {
    portal: 'Farmer portal',
    groups: [
      {
        label: 'Water',
        items: [
          { path: '/farmer', label: 'Dashboard', icon: LayoutDashboard, keywords: 'home overview' },
          { path: '/farmer/find', also: ['/farmer/tubewells'], label: 'Find Tubewells', icon: MapPin, keywords: 'map nearby search price compare book' },
          { path: '/farmer/bookings', label: 'My Bookings', icon: ClipboardList, keywords: 'requests slots status' },
          { path: '/farmer/sharing', label: 'Water Sharing', icon: Users, keywords: 'share session join' },
          { path: '/farmer/fairturn', label: 'FairTurn Allocation', icon: ListOrdered, keywords: 'turn schedule allocation' },
        ],
      },
      {
        label: 'Farm',
        items: [
          { path: '/farmer/crops', label: 'Crop Profiles', icon: Sprout, keywords: 'crops fields wheat stage' },
          { path: '/farmer/aquacrop', label: 'AquaCrop Insights', icon: Droplets, keywords: 'irrigation need simulation soil moisture' },
          { path: '/farmer/weather', label: 'Weather', icon: CloudSun, keywords: 'forecast rain' },
          { path: '/farmer/assistant', label: 'AI Assistant', icon: Bot, keywords: 'chat help question search' },
        ],
      },
      {
        label: 'Records',
        items: [
          { path: '/farmer/usage', label: 'Water Usage', icon: Gauge, keywords: 'hours litres history' },
          { path: '/farmer/costs', label: 'FairCost Reports', icon: Receipt, keywords: 'cost split bill share' },
        ],
      },
    ],
    footer: [SETTINGS],
  },

  owner: {
    portal: 'Tubewell owner portal',
    groups: [
      {
        label: 'Tubewells',
        items: [
          { path: '/owner', label: 'Dashboard', icon: LayoutDashboard, keywords: 'home overview' },
          { path: '/owner/tubewells', label: 'My Tubewells', icon: Droplets, keywords: 'register edit location' },
          { path: '/owner/availability', label: 'Availability', icon: CalendarClock, keywords: 'slots schedule block open' },
        ],
      },
      {
        label: 'Requests',
        items: [
          { path: '/owner/bookings', label: 'Booking Requests', icon: Inbox, keywords: 'accept reject pending' },
          { path: '/owner/sharing', label: 'Water Sharing', icon: Users, keywords: 'sessions approve' },
          { path: '/owner/fairturn', label: 'FairTurn Allocation', icon: ListOrdered, keywords: 'turn schedule allocation' },
        ],
      },
      {
        label: 'Records',
        items: [
          { path: '/owner/usage', label: 'Water Usage', icon: Gauge, keywords: 'hours record confirm' },
          { path: '/owner/costs', label: 'FairCost Reports', icon: Receipt, keywords: 'cost split bill generate' },
        ],
      },
    ],
    footer: [SETTINGS],
  },
};

export const ROLE_HOMES = ['/farmer', '/owner'];

export const navItemsFor = (role) => {
  const nav = NAV_BY_ROLE[role];
  return nav ? [...nav.groups.flatMap((g) => g.items), ...nav.footer] : [];
};

/** Finds the nav item for the current URL (longest matching path wins). */
export function findNavItem(role, pathname) {
  const matchLength = (item) => Math.max(...[item.path, ...(item.also ?? [])].map((p) => (pathname === p || pathname.startsWith(`${p}/`) ? p.length : -1)));
  return navItemsFor(role)
    .filter((item) => matchLength(item) >= 0)
    .sort((a, b) => matchLength(b) - matchLength(a))[0];
}
