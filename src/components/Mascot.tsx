export function Mascot({ size = 120, className = '' }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 200 184" width={size} height={size} className={`mascot ${className}`} aria-hidden="true">
      <ellipse cx="100" cy="168" rx="73" ry="7" fill="#1c2923" opacity="0.1" />
      <circle cx="100" cy="82" r="78" fill="#e6c785" opacity="0.09" />
      <circle cx="100" cy="82" r="54" fill="#e6c785" opacity="0.11" />
      <circle cx="100" cy="74" r="41" fill="none" stroke="#ba9d60" strokeOpacity="0.34" strokeWidth="1.3" strokeDasharray="2 6" />
      {/* open book */}
      <path d="M100 137 C79 121 49 117 19 125 L20 156 C50 148 77 151 100 166 Z" fill="#fbf5e8" stroke="#2a3b31" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M100 137 C121 121 151 117 181 125 L180 156 C150 148 123 151 100 166 Z" fill="#f1e6d2" stroke="#2a3b31" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M100 138 L100 164" fill="none" stroke="#2a3b31" strokeWidth="2" opacity="0.6" />
      <path d="M31 136 C53 132 73 136 90 146 M29 145 C51 141 71 145 89 155 M110 146 C128 136 147 132 169 136 M111 155 C129 145 149 141 171 145" fill="none" stroke="#b69a6b" strokeWidth="2.1" strokeLinecap="round" opacity="0.7" />
      <path d="M100 136 L100 172 L106 166 L112 171 L112 129 Z" fill="#cf8f7d" stroke="#7d4f43" strokeWidth="1.8" strokeLinejoin="round" opacity="0.9" />
      {/* the little golden period & stardust */}
      <circle cx="100" cy="67" r="17" fill="#ebd39f" stroke="#a98645" strokeWidth="2" />
      <circle cx="100" cy="67" r="7" fill="#2b3d32" />
      <path d="M150 37 l2.6 6.8 6.8 2.6 -6.8 2.6 -2.6 6.8 -2.6 -6.8 -6.8 -2.6 6.8 -2.6Z" fill="#e5c475" stroke="#a98645" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M47 48 l1.8 4.6 4.6 1.8 -4.6 1.8 -1.8 4.6 -1.8 -4.6 -4.6 -1.8 4.6 -1.8Z" fill="#e5c475" opacity="0.85" />
      <circle cx="158" cy="92" r="2.6" fill="#cbb78e" /><circle cx="38" cy="94" r="2" fill="#cbb78e" />
    </svg>
  );
}
