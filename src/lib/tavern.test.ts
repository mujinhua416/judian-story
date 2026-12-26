import { describe, expect, it } from 'vitest';
import { createProgressStore } from './progressStore';
import { loadTavernStore, parseTavernReply, sanitizeTavernCharacter, saveTavernStore, TAVERN_STORAGE_KEY } from './tavern';

function memoryStorage() {
  const map = new Map<string, string>();
  return { map, getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value); } };
}

describe('tavern character cards and AI reply parsing', () => {
  it('parses fenced JSON replies and falls back for plain text', () => {
    const parsed = parseTavernReply('```json\n{"reply":"Hello there!","replyZh":"你好呀！","feedback":"Good job.","suggestions":["How are you?","Nice to meet you.","Too many","Extra"]}\n```');
    expect(parsed.reply).toBe('Hello there!');
    expect(parsed.replyZh).toBe('你好呀！');
    expect(parsed.suggestions).toEqual(['How are you?', 'Nice to meet you.', 'Too many']);
    expect(parseTavernReply('Just a plain reply').reply).toBe('Just a plain reply');
    expect(parseTavernReply('{"reply":""}').reply).toContain('reply');
  });

  it('sanitizes custom cards, pictures, levels and voice roles', () => {
    const card = sanitizeTavernCharacter({ id: 'custom-abc', name: '  沈星  ', identity: '书店店员', persona: '温柔安静', level: 'evil', voiceRole: 'alien', portrait: 'https://evil.example/a.png', avatar: 'data:image/webp;base64,UklGRg==' }, 1234);
    expect(card).toMatchObject({ id: 'custom-abc', name: '沈星', identity: '书店店员', level: 'B1', voiceRole: 'player' });
    expect(card?.portrait).toBeUndefined();
    expect(card?.avatar).toContain('data:image/webp');
    expect(sanitizeTavernCharacter({ name: '   ' })).toBeNull();
    const storage = memoryStorage();
    (globalThis as { window?: unknown }).window = { localStorage: storage } as never;
    const saved = saveTavernStore({ characters: card ? [card] : [], histories: { [card?.id ?? 'x']: [{ id: 'm1', role: 'user', en: 'Hello', ts: 1 }] }, activeId: 'custom-abc' });
    expect(saved).toBe(true);
    const loaded = loadTavernStore();
    expect(loaded.characters).toHaveLength(1); expect(loaded.histories['custom-abc'][0].en).toBe('Hello');
    expect(storage.map.get(TAVERN_STORAGE_KEY)).toContain('沈星');
    delete (globalThis as { window?: unknown }).window;
  });

  it('caps tavern XP and bond rewards per day', () => {
    const storage = memoryStorage();
    let current = new Date(2026, 2, 10, 9, 0, 0);
    const store = createProgressStore({ storage, now: () => current });
    store.completeOnboarding({ name: '小满', dailyGoal: 60 });
    const rewards = Array.from({ length: 10 }, () => store.recordTavernChat('zhixia'));
    expect(rewards.slice(0, 8).every((item) => item.xp === 3)).toBe(true);
    expect(rewards.slice(8).every((item) => item.xp === 0)).toBe(true);
    expect(rewards.filter((item) => item.bond === 1)).toHaveLength(6);
    expect(store.getState().story.bonds.zhixia).toBe(6);
    expect(store.getState().daily['2026-03-10'].tavernChats).toBe(10);
  });
});
