import { CHARACTERS } from '../data/characters';
import type { BondCharacterId, CharacterNames, CustomPortraits, HairColor, HairStyle, OutfitColor, PlayerAccessory, PlayerLook, SkinTone, UserProfile } from '../types';

export const DEFAULT_CHARACTER_NAMES: CharacterNames = {
  zhixia: '林知夏',
  yuan: '周予安',
  suyao: '苏遥',
};

export const DEFAULT_CHARACTER_SHORT_NAMES: Record<BondCharacterId, string> = {
  zhixia: '知夏',
  yuan: '予安',
  suyao: '苏遥',
};

export const DEFAULT_PLAYER_LOOK: PlayerLook = {
  skin: 'warm',
  hairStyle: 'short',
  hairColor: 'honey',
  outfitColor: 'lime',
  accessory: 'star',
};

export const SKIN_OPTIONS: { id: SkinTone; label: string; swatch: string }[] = [
  { id: 'fair', label: '冷白', swatch: '#ffe0c4' },
  { id: 'warm', label: '暖杏', swatch: '#f8cfa9' },
  { id: 'tan', label: '小麦', swatch: '#dba67f' },
];

export const HAIR_STYLE_OPTIONS: { id: HairStyle; label: string }[] = [
  { id: 'short', label: '栗棕微卷' },
  { id: 'bob', label: '黑发波波' },
  { id: 'ponytail', label: '利落马尾' },
  { id: 'buns', label: '半扎丸子' },
];

export const HAIR_COLOR_OPTIONS: { id: HairColor; label: string; swatch: string }[] = [
  { id: 'ink', label: '墨黑', swatch: '#29312d' },
  { id: 'chestnut', label: '栗棕', swatch: '#6a432d' },
  { id: 'honey', label: '蜜金', swatch: '#b97b38' },
  { id: 'coral', label: '珊瑚', swatch: '#c85e50' },
  { id: 'violet', label: '星紫', swatch: '#53418a' },
];

export const OUTFIT_COLOR_OPTIONS: { id: OutfitColor; label: string; swatch: string }[] = [
  { id: 'lime', label: '青柠', swatch: '#c8f560' },
  { id: 'sky', label: '天蓝', swatch: '#82cef4' },
  { id: 'coral', label: '珊瑚', swatch: '#ff7a59' },
  { id: 'violet', label: '香芋', swatch: '#b8a3ff' },
  { id: 'yellow', label: '暖黄', swatch: '#ffd65a' },
];

export const ACCESSORY_OPTIONS: { id: PlayerAccessory; label: string }[] = [
  { id: 'none', label: '不戴' },
  { id: 'glasses', label: '圆框眼镜' },
  { id: 'headphones', label: '头戴耳机' },
  { id: 'star', label: '星星发卡' },
  { id: 'flower', label: '小花发夹' },
];

const LOOK_IDS: Record<keyof PlayerLook, string[]> = {
  skin: SKIN_OPTIONS.map((item) => item.id),
  hairStyle: HAIR_STYLE_OPTIONS.map((item) => item.id),
  hairColor: HAIR_COLOR_OPTIONS.map((item) => item.id),
  outfitColor: OUTFIT_COLOR_OPTIONS.map((item) => item.id),
  accessory: ACCESSORY_OPTIONS.map((item) => item.id),
};

function cleanName(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/\s+/g, ' ').trim().slice(0, 8);
  return cleaned || fallback;
}

export function sanitizeCharacterNames(input?: Partial<CharacterNames> | null): CharacterNames {
  return {
    zhixia: cleanName(input?.zhixia, DEFAULT_CHARACTER_NAMES.zhixia),
    yuan: cleanName(input?.yuan, DEFAULT_CHARACTER_NAMES.yuan),
    suyao: cleanName(input?.suyao, DEFAULT_CHARACTER_NAMES.suyao),
  };
}

export function sanitizePlayerLook(input?: Partial<PlayerLook> | null): PlayerLook {
  const result = { ...DEFAULT_PLAYER_LOOK };
  for (const key of Object.keys(LOOK_IDS) as (keyof PlayerLook)[]) {
    const value = input?.[key];
    if (typeof value === 'string' && LOOK_IDS[key].includes(value)) (result as Record<string, string>)[key] = value;
  }
  return result;
}

export function getCharacterFullName(names: CharacterNames | null | undefined, id: BondCharacterId): string {
  const input = names?.[id];
  return typeof input === 'string' && input.trim() ? input.trim() : DEFAULT_CHARACTER_NAMES[id];
}

export function getCharacterShortName(names: CharacterNames | null | undefined, id: BondCharacterId): string {
  const full = getCharacterFullName(names, id);
  return full === DEFAULT_CHARACTER_NAMES[id] ? DEFAULT_CHARACTER_SHORT_NAMES[id] : full;
}

export function speakerDisplayName(speaker: string, profile: Pick<UserProfile, 'name' | 'characterNames'>): string {
  if (speaker === 'narrator') return '';
  if (speaker === 'player') return profile.name || '你';
  if (speaker === 'zhixia' || speaker === 'yuan' || speaker === 'suyao') return getCharacterFullName(profile.characterNames, speaker);
  return '';
}

const ORIGINAL_NAME_PATTERN = /林知夏|知夏|周予安|予安|苏遥/g;

/** 把剧情原文里的默认姓名一次替换成自定义称呼（单次扫描，不会把替换结果再替换一遍）。 */
export function localizeCharacterText(text: string, names: CharacterNames | null | undefined): string {
  if (!text || !names) return text;
  const input = sanitizeCharacterNames(names);
  return text.replace(ORIGINAL_NAME_PATTERN, (token) => {
    if (token === '林知夏') return getCharacterFullName(input, 'zhixia');
    if (token === '知夏') return getCharacterShortName(input, 'zhixia');
    if (token === '周予安') return getCharacterFullName(input, 'yuan');
    if (token === '予安') return getCharacterShortName(input, 'yuan');
    return getCharacterShortName(input, 'suyao');
  });
}

export function characterLabel(names: CharacterNames | null | undefined, id: BondCharacterId, fallback = ''): string {
  return getCharacterShortName(names, id) || CHARACTERS[id]?.shortName || fallback;
}
const CUSTOM_PORTRAIT_KEYS: (keyof CustomPortraits)[] = ['player', 'playerAvatar', 'zhixia', 'yuan', 'suyao'];
const IMAGE_DATA_URL = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PORTRAIT_DATA_URL = 700_000;

/** 只接受本机压缩产生的 PNG/JPEG/WebP data URL，挡住外链、脚本和其它字段。 */
export function sanitizeCustomPortraits(input: unknown): CustomPortraits {
  const source = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const result: CustomPortraits = {};
  for (const key of CUSTOM_PORTRAIT_KEYS) {
    const value = source[key];
    if (typeof value === 'string' && value.length <= MAX_PORTRAIT_DATA_URL && IMAGE_DATA_URL.test(value)) {
      result[key] = value;
    }
  }
  return result;
}
