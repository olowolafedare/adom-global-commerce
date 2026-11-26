export function BackpackArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 420" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="bpBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--adom-moss, #6aa87a)" />
          <stop offset="1" stopColor="var(--primary, #2f6b4f)" />
        </linearGradient>
        <linearGradient id="bpFlap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--adom-deep, #264f3d)" />
          <stop offset="1" stopColor="var(--primary, #2f6b4f)" />
        </linearGradient>
      </defs>

      {/* topo rings behind pack */}
      <circle cx="210" cy="215" r="180" stroke="var(--adom-moss, #6aa87a)" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="6 10" />
      <circle cx="210" cy="215" r="140" stroke="var(--adom-moss, #6aa87a)" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="2 12" />
      <circle cx="210" cy="215" r="100" stroke="var(--adom-amber, #d99a3d)" strokeOpacity="0.4" strokeWidth="2" strokeDasharray="10 8" />

      {/* side straps */}
      <path d="M112 150c-26 22-40 56-40 92s14 70 40 92" stroke="var(--adom-amber, #d99a3d)" strokeWidth="14" strokeLinecap="round" />
      <path d="M308 150c26 22 40 56 40 92s-14 70-40 92" stroke="var(--adom-amber, #d99a3d)" strokeWidth="14" strokeLinecap="round" />
      <rect x="96" y="216" width="34" height="18" rx="9" fill="var(--adom-amber, #d99a3d)" />
      <rect x="290" y="216" width="34" height="18" rx="9" fill="var(--adom-amber, #d99a3d)" />

      {/* body */}
      <rect x="118" y="96" width="184" height="228" rx="52" fill="url(#bpBody)" />
      {/* flap */}
      <path d="M126 130c0-36 38-62 84-62s84 26 84 62v18H126v-18Z" fill="url(#bpFlap)" />
      <path d="M126 146h168" stroke="var(--card, #fff)" strokeOpacity="0.5" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" />

      {/* top handle */}
      <path d="M186 52c0-14 10-24 24-24s24 10 24 24" stroke="var(--adom-deep, #264f3d)" strokeWidth="12" strokeLinecap="round" />

      {/* front pocket */}
      <rect x="158" y="196" width="104" height="86" rx="26" fill="var(--adom-deep, #264f3d)" />
      <rect x="170" y="208" width="80" height="62" rx="18" fill="var(--adom-moss, #6aa87a)" />
      <path d="M170 224h80" stroke="var(--adom-deep, #264f3d)" strokeOpacity="0.4" strokeWidth="3" strokeDasharray="1 6" strokeLinecap="round" />

      {/* buckles */}
      <rect x="192" y="168" width="36" height="26" rx="8" fill="var(--adom-amber, #d99a3d)" />
      <rect x="200" y="176" width="20" height="10" rx="4" fill="var(--card, #fff)" />
      <rect x="192" y="286" width="36" height="14" rx="7" fill="var(--adom-amber, #d99a3d)" />

      {/* stitches */}
      <rect x="132" y="110" width="156" height="200" rx="42" stroke="var(--card, #fff)" strokeOpacity="0.25" strokeWidth="2" strokeDasharray="2 8" />
    </svg>
  );
}
