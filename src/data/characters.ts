import type { Accent, SpeakerId, ThemeColor } from '../types';

export interface CharacterInfo {
  id: SpeakerId;
  name: string;
  shortName: string;
  role: string;
  tagline: string;
  color: ThemeColor;
  hex: string;
  accent: Accent;
  rate: number;
  pitch: number;
}

export const CHARACTERS: Record<SpeakerId, CharacterInfo> = {
  zhixia: {
    id: 'zhixia',
    name: '林知夏',
    shortName: '知夏',
    role: '英语社社长 · 高二',
    tagline: '“Not bad.” 是她最高的表扬。',
    color: 'coral',
    hex: '#ff7a59',
    accent: 'en-US',
    rate: 0.94,
    pitch: 1.08,
  },
  yuan: {
    id: 'yuan',
    name: '周予安',
    shortName: '予安',
    role: '广播站 DJ · 同班同学',
    tagline: '“先开口，再完美。”',
    color: 'sky',
    hex: '#68c7f5',
    accent: 'en-US',
    rate: 1.06,
    pitch: 1.12,
  },
  suyao: {
    id: 'suyao',
    name: '苏遥',
    shortName: '苏遥',
    role: '校刊编辑 · 高二',
    tagline: '“慢慢读，英语会自己发光。”',
    color: 'violet',
    hex: '#b39cff',
    accent: 'en-GB',
    rate: 0.88,
    pitch: 0.98,
  },
  player: {
    id: 'player',
    name: '你',
    shortName: '你',
    role: '转学生 · 英语社新成员',
    tagline: '这一次，英语不是作业，是故事。',
    color: 'lime',
    hex: '#c8f560',
    accent: 'en-US',
    rate: 0.96,
    pitch: 1.0,
  },
  narrator: {
    id: 'narrator',
    name: '',
    shortName: '',
    role: '',
    tagline: '',
    color: 'yellow',
    hex: '#ffd65a',
    accent: 'en-US',
    rate: 0.96,
    pitch: 1.0,
  },
};

export const BOND_NAMES = { zhixia: '知夏', yuan: '予安', suyao: '苏遥' } as const;
