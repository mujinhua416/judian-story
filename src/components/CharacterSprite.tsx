import type { BondCharacterId, CharacterExpression } from '../types';

export interface CharacterSpriteProps { who: BondCharacterId; expression?: CharacterExpression; className?: string; srcOverride?: string | null; }

const PORTRAIT_FILE: Record<BondCharacterId, string> = { zhixia: 'zhixia.webp', yuan: 'yuan.webp', suyao: 'suyao.webp' };

const PORTRAIT_LABEL: Record<BondCharacterId, string> = { zhixia: '林知夏', yuan: '周予安', suyao: '苏遥' };

/**
 * 角色立绘：FLUX 生成的原创半身插画，经边缘抠图后作为透明 WebP 使用。
 * 表情主要由文字/语气/小动效承担，立绘本身保留同一张柔和的神情，
 * 避免旧版矢量拼接带来的僵硬与「恐怖谷」感。
 */
export function CharacterSprite({ who, expression = 'neutral', className = '', srcOverride }: CharacterSpriteProps) {
  const base = import.meta.env.BASE_URL || './';
  const custom = typeof srcOverride === 'string' && srcOverride.startsWith('data:image/');
  return (
    <img
      className={`character-sprite sprite-${who} expr-${expression} ${custom ? 'is-custom' : ''} ${className}`.trim()}
      src={custom ? (srcOverride as string) : `${base}characters/${PORTRAIT_FILE[who]}`}
      alt={`${PORTRAIT_LABEL[who]}的立绘`}
      draggable={false}
      decoding="async"
    />
  );
}