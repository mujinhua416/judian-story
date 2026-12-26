export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="brand-mark">
      <rect width="64" height="64" rx="18" fill="#1e2d26" />
      <rect x="4.5" y="4.5" width="55" height="55" rx="14.5" fill="none" stroke="#efdfbe" strokeOpacity="0.28" />
      <circle cx="32" cy="32" r="19.5" fill="none" stroke="#efdfbe" strokeOpacity="0.2" />
      <text x="31.5" y="43.5" textAnchor="middle" fontFamily="'Songti SC', 'STSong', 'Noto Serif CJK SC', 'SimSun', Georgia, serif" fontSize="31" fontWeight="700" fill="#f4ead6">句</text>
      <circle cx="49.5" cy="49" r="3.2" fill="#dca278" />
      <path d="M49 7.5l1.6 4.1 4.1 1.6-4.1 1.6L49 19l-1.6-4.2-4.1-1.6 4.1-1.6L49 7.5Z" fill="#e9cf9d" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <a className="brand" href="#/home" aria-label="句点物语 · 回到故事大厅">
      <BrandMark size={compact ? 32 : 38} />
      <span className="brand-copy">
        <span className="brand-name">句点<span className="brand-dot">.</span>物语</span>
        {!compact ? <span className="brand-sub">放课后的英语社</span> : null}
      </span>
    </a>
  );
}
