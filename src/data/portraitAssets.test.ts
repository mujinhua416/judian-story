import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const PORTRAITS = ['zhixia', 'yuan', 'suyao', 'player-short', 'player-short-avatar', 'player-bob', 'player-bob-avatar', 'player-ponytail', 'player-ponytail-avatar', 'player-buns', 'player-buns-avatar'];

function bytesFor(name: string): Buffer {
  return fs.readFileSync(path.join(process.cwd(), 'public', 'characters', `${name}.webp`));
}

describe('AI-assisted portrait assets', () => {
  it('ships three heroine sprites, four protagonist portraits and four avatar crops as WebP', () => {
    for (const name of PORTRAITS) {
      const bytes = bytesFor(name);
      expect(bytes.length, `${name} should be non-trivial`).toBeGreaterThan(9_000);
      expect(bytes.subarray(0, 4).toString('ascii'), `${name} starts with RIFF`).toBe('RIFF');
      expect(bytes.subarray(8, 12).toString('ascii'), `${name} is WebP`).toBe('WEBP');
    }
  });

  it('lists every portrait in the service worker precache', () => {
    const sw = fs.readFileSync(path.join(process.cwd(), 'public', 'sw.js'), 'utf8');
    for (const name of PORTRAITS) expect(sw, `${name} should be precached`).toContain(`'${name}'`);
    expect(sw).toContain('judian-story-shell-v9');
  });
});
