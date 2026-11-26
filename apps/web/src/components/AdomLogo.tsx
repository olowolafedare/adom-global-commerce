export function AdomLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* backpack body */}
      <rect x="10" y="14" width="28" height="26" rx="8" fill="var(--primary, #2f6b4f)" />
      {/* top flap */}
      <path
        d="M12 18c0-4.4 5.4-8 12-8s12 3.6 12 8v2H12v-2Z"
        fill="var(--adom-deep, #264f3d)"
      />
      {/* pocket */}
      <rect x="17" y="26" width="14" height="10" rx="4" fill="var(--adom-moss, #6aa87a)" />
      {/* buckle */}
      <rect x="21.5" y="23" width="5" height="5" rx="1.4" fill="var(--adom-amber, #d99a3d)" />
      <rect x="22.6" y="24.1" width="2.8" height="2.8" rx="0.8" fill="var(--card, #fff)" />
      {/* straps */}
      <path
        d="M13 18c-3 2-5 6-5 10s2 8 5 9M35 18c3 2 5 6 5 10s-2 8-5 9"
        stroke="var(--adom-amber, #d99a3d)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
