import type { HairStyle, PlayerLook } from '../types';

const PORTRAIT_FILE: Record<HairStyle, string> = {
  short: 'player-short.webp',
  bob: 'player-bob.webp',
  ponytail: 'player-ponytail.webp',
  buns: 'player-buns.webp',
};

const AVATAR_FILE: Record<HairStyle, string> = {
  short: 'player-short-avatar.webp',
  bob: 'player-bob-avatar.webp',
  ponytail: 'player-ponytail-avatar.webp',
  buns: 'player-buns-avatar.webp',
};

const AVATAR_BG: Record<HairStyle, string> = {
  short: '#e9efe4', bob: '#f7efdb', ponytail: '#e6eff0', buns: '#f4ebef',
};

function baseUrl(): string { return import.meta.env.BASE_URL || './'; }

export function PlayerSprite({ look, className = '', srcOverride }: { look: PlayerLook; className?: string; srcOverride?: string | null }) {
  const file = PORTRAIT_FILE[look.hairStyle] ?? PORTRAIT_FILE.short;
  const custom = typeof srcOverride === 'string' && srcOverride.startsWith('data:image/');
  return <img className={`player-sprite ${custom ? 'is-custom' : ''} ${className}`.trim()} src={custom ? (srcOverride as string) : `${baseUrl()}characters/${file}`} alt="我的自定义立绘" draggable={false} decoding="async" />;
}

export function PlayerAvatar({ look, size = 44, className = '', srcOverride }: { look: PlayerLook; size?: number; className?: string; srcOverride?: string | null }) {
  const file = AVATAR_FILE[look.hairStyle] ?? AVATAR_FILE.short;
  const custom = typeof srcOverride === 'string' && srcOverride.startsWith('data:image/');
  return (
    <span className={`player-avatar ${custom ? 'is-custom' : ''} ${className}`.trim()} style={{ width: size, height: size, background: AVATAR_BG[look.hairStyle] ?? AVATAR_BG.short }}>
      <img src={custom ? (srcOverride as string) : `${baseUrl()}characters/${file}`} alt="我的自定义头像" draggable={false} decoding="async" />
    </span>
  );
}