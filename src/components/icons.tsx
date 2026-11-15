import type { ReactNode } from "react";

function I({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" className={className} width="20" height="20">
      {children}
    </svg>
  );
}

export const IconRevenue = (p: any) => <I {...p}><path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></I>;
export const IconClock = (p: any) => <I {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></I>;
export const IconTruck = (p: any) => <I {...p}><path d="M1 3h15v13H1zM16 8h4l3 3v5h-7" /><circle cx="5.5" cy="18.5" r="2" /><circle cx="18.5" cy="18.5" r="2" /></I>;
export const IconFuel = (p: any) => <I {...p}><path d="M3 22h12V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" /><path d="M15 9h3a2 2 0 0 1 2 2v6a2 2 0 0 0 2 2 2 2 0 0 0 2-2V8l-4-4" /><path d="M3 10h12" /></I>;
export const IconUser = (p: any) => <I {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v1" /></I>;
export const IconLogout = (p: any) => <I {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></I>;
export const IconUsers = (p: any) => <I {...p}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13A4 4 0 0 1 16 11" /></I>;
export const IconFile = (p: any) => <I {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M9 13h6M9 17h4" /></I>;
export const IconInvoice = (p: any) => <I {...p}><path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 V2l-3 2-3-2-3 2-3-2z" /><path d="M8 8h8M8 12h5" /></I>;
export const IconTrend = (p: any) => <I {...p}><path d="M22 7l-8.5 8.5-5-5L2 17" /><path d="M16 7h6v6" /></I>;
export const IconSpark = (p: any) => <I {...p}><path d="M13 2 3 14h9l-1 8 10-12h-9z" /></I>;

export const IconCheck = (p: any) => <I {...p}><path d="M20 6 9 17l-5-5" /></I>;
export const IconArrowRight = (p: any) => <I {...p}><path d="M5 12h14M13 5l7 7-7 7" /></I>;
export const IconPlus = (p: any) => <I {...p}><path d="M12 5v14M5 12h14" /></I>;
/** "More actions": three dots in a row. */
export const IconMore = (p: any) => <I {...p}><circle cx="5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="19" cy="12" r="1.2" /></I>;
/** A list of operations (the Actions menu). */
export const IconMenuList = (p: any) => <I {...p}><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></I>;
export const IconGlobe = (p: any) => <I {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 4 6 4 9s-1.5 6.4-4 9c-2.5-2.6-4-6-4-9s1.5-6.4 4-9z" /></I>;
export const IconShield = (p: any) => <I {...p}><path d="M12 2 4 5v6c0 5 3.4 8.6 8 11 4.6-2.4 8-6 8-11V5z" /><path d="m9 12 2 2 4-4" /></I>;
export const IconBolt = (p: any) => <I {...p}><path d="M13 2 3 14h9l-1 8 10-12h-9z" /></I>;
export const IconLayers = (p: any) => <I {...p}><path d="m12 2 9 5-9 5-9-5z" /><path d="m3 12 9 5 9-5M3 17l9 5 9-5" /></I>;

export const IconGrid = (p: any) => <I {...p}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></I>;
export const IconSearch = (p: any) => <I {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></I>;
export const IconBell = (p: any) => <I {...p}><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></I>;
export const IconSun = (p: any) => <I {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></I>;
export const IconMoon = (p: any) => <I {...p}><path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z" /></I>;
export const IconChevronDown = (p: any) => <I {...p}><path d="m6 9 6 6 6-6" /></I>;
export const IconFilter = (p: any) => <I {...p}><path d="M22 3H2l8 9.46V19l4 2v-8.54z" /></I>;
export const IconCard = (p: any) => <I {...p}><rect x="2" y="5" width="20" height="14" rx="2.5" /><path d="M2 10h20M6 15h4" /></I>;
export const IconCash = (p: any) => <I {...p}><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="3" /><path d="M6 9v.01M18 15v.01" /></I>;
export const IconMail = (p: any) => <I {...p}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m2 6 10 7 10-7" /></I>;
export const IconReport = (p: any) => <I {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M9 13v4M12 11v6M15 15v2" /></I>;
export const IconBuilding = (p: any) => <I {...p}><rect x="4" y="3" width="16" height="18" rx="1" /><path d="M9 8h1M14 8h1M9 12h1M14 12h1M9 16h1M14 16h1" /><path d="M10 21v-4h4v4" /></I>;
export const IconCalendar = (p: any) => <I {...p}><rect x="3" y="4" width="18" height="18" rx="1" /><path d="M16 2v4M8 2v4M3 10h18" /></I>;
