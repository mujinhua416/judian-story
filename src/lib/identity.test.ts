import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../data/characters';
import { DEFAULT_CHARACTER_NAMES, DEFAULT_PLAYER_LOOK, getCharacterFullName, getCharacterShortName, localizeCharacterText, sanitizeCharacterNames, sanitizeCustomPortraits, sanitizePlayerLook, speakerDisplayName } from './identity';

describe('custom character names', () => {
  it('falls back to the original names and aligns defaults with the cast', () => {
    expect(DEFAULT_CHARACTER_NAMES).toEqual({ zhixia: '林知夏', yuan: '周予安', suyao: '苏遥' });
    expect(DEFAULT_CHARACTER_NAMES.zhixia).toBe(CHARACTERS.zhixia.name);
    expect(getCharacterShortName(DEFAULT_CHARACTER_NAMES, 'zhixia')).toBe('知夏');
    expect(getCharacterFullName(undefined, 'yuan')).toBe('周予安');
    expect(speakerDisplayName('player', { name: '阿遥', characterNames: DEFAULT_CHARACTER_NAMES })).toBe('阿遥');
    expect(speakerDisplayName('narrator', { name: '阿遥', characterNames: DEFAULT_CHARACTER_NAMES })).toBe('');
  });

  it('localizes full and short default names in one pass, including narrative text', () => {
    const names = { zhixia: '夏夏', yuan: '小安', suyao: '遥遥' };
    expect(localizeCharacterText('知夏看着予安，苏遥笑了。林知夏也在。周予安点点头。', names)).toBe('夏夏看着小安，遥遥笑了。夏夏也在。小安点点头。');
    expect(localizeCharacterText('知夏的默契', names)).toBe('夏夏的默契');
    // A new name that looks like another original name must not be replaced again.
    expect(localizeCharacterText('知夏和予安', { zhixia: '予安', yuan: '知夏', suyao: '苏遥' })).toBe('予安和知夏');
    expect(localizeCharacterText('No names here.', names)).toBe('No names here.');
  });

  it('sanitizes whitespace, length, blank values and invalid look options', () => {
    expect(sanitizeCharacterNames({ zhixia: '  夏天   同学  ', yuan: '', suyao: undefined })).toEqual({ zhixia: '夏天 同学', yuan: '周予安', suyao: '苏遥' });
    expect(sanitizeCharacterNames({ zhixia: '123456789012345' }).zhixia).toHaveLength(8);
    expect(sanitizePlayerLook({ skin: 'tan', hairStyle: 'buns', hairColor: 'coral', outfitColor: 'sky', accessory: 'flower' })).toEqual({ skin: 'tan', hairStyle: 'buns', hairColor: 'coral', outfitColor: 'sky', accessory: 'flower' });
    expect(sanitizePlayerLook({ skin: 'alien' as never, hairStyle: 'mohawk' as never, outfitColor: 'pink' as never })).toEqual(DEFAULT_PLAYER_LOOK);
  });
});
describe('custom portrait sanitizer', () => {
  const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=';
  it('keeps only local image data URLs for known portrait slots', () => {
    const cleaned = sanitizeCustomPortraits({
      player: tinyPng,
      playerAvatar: tinyPng,
      zhixia: 'https://example.com/a.png',
      yuan: 'javascript:alert(1)',
      suyao: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      extra: tinyPng,
    });
    expect(cleaned).toEqual({ player: tinyPng, playerAvatar: tinyPng });
    expect(sanitizeCustomPortraits(null)).toEqual({});
    expect(sanitizeCustomPortraits('oops')).toEqual({});
    expect(sanitizeCustomPortraits({ zhixia: tinyPng + 'A'.repeat(700_000) })).toEqual({});
  });
});
