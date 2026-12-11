import { useId } from "react";
import type { BadgeId, ShopItemId } from "@/lib/nutri-points";
import { getShopItem } from "@/lib/nutri-points";

/** Detailed extra-large SVG icon for every Shop / Inventory item. */
export function ShopItemIcon({ id, size = 96, className = "" }: { id: ShopItemId; size?: number; className?: string }) {
  const uid = useId().replace(/:/g, "");

  if (id === "silver-badge") {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-hidden>
        <defs>
          <linearGradient id={`${uid}-ribL`} x1="20" y1="6" x2="42" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient id={`${uid}-ribR`} x1="76" y1="6" x2="54" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id={`${uid}-rim`} x1="18" y1="24" x2="78" y2="88" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="45%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
          <radialGradient id={`${uid}-face`} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#94A3B8" />
          </radialGradient>
        </defs>
        {/* Ribbon */}
        <path d="M24 8H40L48 34H34L24 8Z" fill={`url(#${uid}-ribL)`} />
        <path d="M72 8H56L48 34H62L72 8Z" fill={`url(#${uid}-ribR)`} />
        <path d="M37 8H42L47 26H43L37 8Z" fill="#93C5FD" opacity="0.55" />
        {/* Clasp */}
        <rect x="41" y="24" width="14" height="7" rx="3" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
        {/* Outer Scalloped Medal Rim */}
        <circle cx="48" cy="57" r="30" fill={`url(#${uid}-rim)`} stroke="#475569" strokeWidth="1.5" />
        <circle cx="48" cy="57" r="24" fill={`url(#${uid}-face)`} stroke="#94A3B8" strokeWidth="1.5" />
        <circle cx="48" cy="57" r="20" stroke="#F8FAFC" strokeWidth="1" strokeDasharray="3 2.5" opacity="0.8" />
        {/* Center Star Emblem */}
        <path
          d="M48 41L52.6 50.5L63 52L55.5 59.3L57.3 69.7L48 64.8L38.7 69.7L40.5 59.3L33 52L43.4 50.5L48 41Z"
          fill="#F8FAFC"
          stroke="#64748B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Specular Gleam */}
        <path d="M28 45C31 38 38 33 46 33" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
        <circle cx="67" cy="40" r="2.2" fill="#FFFFFF" />
      </svg>
    );
  }

  if (id === "gold-badge") {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-hidden>
        <defs>
          <linearGradient id={`${uid}-ribL`} x1="20" y1="6" x2="44" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <linearGradient id={`${uid}-ribR`} x1="76" y1="6" x2="52" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F87171" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
          <linearGradient id={`${uid}-rim`} x1="18" y1="26" x2="78" y2="88" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="45%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <radialGradient id={`${uid}-face`} cx="36%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="50%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </radialGradient>
        </defs>
        {/* Ribbon */}
        <path d="M23 7H40L48 34H34L23 7Z" fill={`url(#${uid}-ribL)`} />
        <path d="M73 7H56L48 34H62L73 7Z" fill={`url(#${uid}-ribR)`} />
        <path d="M30 7H35L43 30H38L30 7Z" fill="#FDE047" opacity="0.8" />
        <path d="M61 7H66L58 30H53L61 7Z" fill="#FDE047" opacity="0.8" />
        {/* Clasp */}
        <rect x="40" y="23" width="16" height="8" rx="3" fill="#FCD34D" stroke="#92400E" strokeWidth="1.5" />
        {/* Medal */}
        <circle cx="48" cy="57" r="31" fill={`url(#${uid}-rim)`} stroke="#78350F" strokeWidth="1.5" />
        <circle cx="48" cy="57" r="24.5" fill={`url(#${uid}-face)`} stroke="#B45309" strokeWidth="1.5" />
        {/* Laurel Arcs */}
        <path d="M31 66C27 59 27 49 33 43" stroke="#FEF9C3" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="2 3.5" />
        <path d="M65 66C69 59 69 49 63 43" stroke="#FEF9C3" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="2 3.5" />
        {/* Center Star */}
        <path
          d="M48 40L52.8 50.2L64 51.8L55.8 59.6L57.8 70.8L48 65.5L38.2 70.8L40.2 59.6L32 51.8L43.2 50.2L48 40Z"
          fill="#FEF9C3"
          stroke="#B45309"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="48" cy="56" r="4.5" fill="#F59E0B" />
        {/* Sparkles */}
        <path d="M69 37L70.5 40.5L74 42L70.5 43.5L69 47L67.5 43.5L64 42L67.5 40.5L69 37Z" fill="#FEF08A" />
      </svg>
    );
  }

  if (id === "platinum-badge") {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-hidden>
        <defs>
          <linearGradient id={`${uid}-ribL`} x1="20" y1="6" x2="44" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id={`${uid}-ribR`} x1="76" y1="6" x2="52" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <linearGradient id={`${uid}-rim`} x1="16" y1="24" x2="80" y2="88" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="40%" stopColor="#BAE6FD" />
            <stop offset="75%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <radialGradient id={`${uid}-face`} cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#64748B" />
          </radialGradient>
        </defs>
        {/* Ribbon */}
        <path d="M22 7H40L48 34H34L22 7Z" fill={`url(#${uid}-ribL)`} />
        <path d="M74 7H56L48 34H62L74 7Z" fill={`url(#${uid}-ribR)`} />
        <path d="M35 7H39L46 31H42L35 7Z" fill="#E0F2FE" opacity="0.85" />
        <path d="M57 7H61L54 31H50L57 7Z" fill="#E0F2FE" opacity="0.85" />
        {/* Clasp */}
        <rect x="40" y="23" width="16" height="8" rx="3" fill="#E0F2FE" stroke="#475569" strokeWidth="1.5" />
        {/* Octagonal/Beveled Platinum Medal */}
        <circle cx="48" cy="57" r="31" fill={`url(#${uid}-rim)`} stroke="#334155" strokeWidth="1.6" />
        <polygon
          points="48,30 67,38 75,57 67,76 48,84 29,76 21,57 29,38"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          opacity="0.7"
        />
        <circle cx="48" cy="57" r="23.5" fill={`url(#${uid}-face)`} stroke="#64748B" strokeWidth="1.4" />
        {/* Crown + Star Crest */}
        <path
          d="M36 62L38 49L44 54L48 44L52 54L58 49L60 62H36Z"
          fill="#FFFFFF"
          stroke="#334155"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <rect x="36" y="63.5" width="24" height="4" rx="2" fill="#38BDF8" stroke="#334155" strokeWidth="1.2" />
        {/* Gleams */}
        <path d="M70 34L72 38L76 40L72 42L70 46L68 42L64 40L68 38L70 34Z" fill="#FFFFFF" />
        <path d="M24 44L25.2 46.8L28 48L25.2 49.2L24 52L22.8 49.2L20 48L22.8 46.8L24 44Z" fill="#BAE6FD" />
      </svg>
    );
  }

  if (id === "diamond-badge") {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-hidden>
        <defs>
          <linearGradient id={`${uid}-ribL`} x1="20" y1="6" x2="44" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#312E81" />
          </linearGradient>
          <linearGradient id={`${uid}-ribR`} x1="76" y1="6" x2="52" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <linearGradient id={`${uid}-rim`} x1="16" y1="24" x2="80" y2="88" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="45%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
          <radialGradient id={`${uid}-core`} cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="100%" stopColor="#0F172A" />
          </radialGradient>
        </defs>
        {/* Ribbon */}
        <path d="M22 7H40L48 34H34L22 7Z" fill={`url(#${uid}-ribL)`} />
        <path d="M74 7H56L48 34H62L74 7Z" fill={`url(#${uid}-ribR)`} />
        <path d="M35 7H39L46 31H42L35 7Z" fill="#A5F3FC" opacity="0.85" />
        <path d="M57 7H61L54 31H50L57 7Z" fill="#DDD6FE" opacity="0.85" />
        {/* Clasp */}
        <rect x="40" y="23" width="16" height="8" rx="3" fill="#A5F3FC" stroke="#312E81" strokeWidth="1.5" />
        {/* Beveled Outer Ring */}
        <circle cx="48" cy="57" r="31" fill={`url(#${uid}-rim)`} stroke="#312E81" strokeWidth="1.6" />
        <circle cx="48" cy="57" r="24" fill={`url(#${uid}-core)`} stroke="#7DD3FC" strokeWidth="1.5" />
        {/* Faceted Diamond */}
        <polygon points="36,44 60,44 68,54 48,75 28,54" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points="36,44 60,44 54,54 42,54" fill="#E0F2FE" />
        <polygon points="36,44 42,54 28,54" fill="#7DD3FC" />
        <polygon points="60,44 68,54 54,54" fill="#0EA5E9" />
        <polygon points="42,54 54,54 48,75" fill="#7DD3FC" />
        <polygon points="28,54 42,54 48,75" fill="#0284C7" />
        <polygon points="54,54 68,54 48,75" fill="#0369A1" />
        {/* Sparkles */}
        <path d="M72 34L74 39L79 41L74 43L72 48L70 43L65 41L70 39L72 34Z" fill="#A5F3FC" />
        <path d="M23 39L24.5 42.5L28 44L24.5 45.5L23 49L21.5 45.5L18 44L21.5 42.5L23 39Z" fill="#E0F2FE" />
      </svg>
    );
  }

  // streak-saver: detailed flame inside a protective shield
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-shield`} x1="16" y1="10" x2="80" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="50%" stopColor="#15803D" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
        <linearGradient id={`${uid}-shieldIn`} x1="24" y1="18" x2="72" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#065F46" />
          <stop offset="100%" stopColor="#022C22" />
        </linearGradient>
        <linearGradient id={`${uid}-flame`} x1="48" y1="24" x2="48" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
      </defs>
      {/* Shield Outer Shell */}
      <path
        d="M48 8L80 20V46C80 67.5 66.2 82.5 48 89C29.8 82.5 16 67.5 16 46V20L48 8Z"
        fill={`url(#${uid}-shield)`}
        stroke="#A7F3D0"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Shield Inner Bevel */}
      <path
        d="M48 15L73 24.5V46C73 63.5 62.2 75.8 48 81.5C33.8 75.8 23 63.5 23 46V24.5L48 15Z"
        fill={`url(#${uid}-shieldIn)`}
        stroke="#6EE7B7"
        strokeWidth="1.2"
        opacity="0.95"
      />
      {/* Streak Flame Inside Shield */}
      <path
        d="M49.5 25C49.5 25 63 36.5 63 51C63 60.8 56.3 68.5 48 68.5C39.7 68.5 33 60.8 33 51C33 44.5 36.5 39 40 35.5C40 40.5 43 43 43 43C43 35.5 49.5 25 49.5 25Z"
        fill={`url(#${uid}-flame)`}
        stroke="#FEF08A"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Inner Core Flame */}
      <path
        d="M48.5 42C48.5 42 55 48.5 55 55.5C55 60.5 51.9 64.5 48 64.5C44.1 64.5 41 60.5 41 55.5C41 52 43 49 45 47C45 50 47 51 47 51C47 47 48.5 42 48.5 42Z"
        fill="#FEF08A"
      />
      {/* Shield Glints */}
      <path d="M27 28L46 21" stroke="#A7F3D0" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <circle cx="67" cy="28" r="2" fill="#A7F3D0" />
    </svg>
  );
}

/** Compact badge shown inline beside names on Leaderboards and Settings. */
export function EquippedBadgeIcon({
  badge,
  size = 20,
  showLabel = false,
}: {
  badge: BadgeId | null | undefined;
  size?: number;
  showLabel?: boolean;
}) {
  if (!badge) return null;
  const item = getShopItem(badge);
  return (
    <span className="inline-flex items-center gap-1 shrink-0" title={item.name}>
      <ShopItemIcon id={badge} size={size} />
      {showLabel && <span className="text-[11px] font-semibold text-leaf">{item.name}</span>}
    </span>
  );
}
