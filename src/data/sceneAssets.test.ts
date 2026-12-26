import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SCENES = ['gate', 'clubroom', 'classroom', 'rooftop', 'library', 'studio', 'stage', 'night'];

describe('painted scene assets', () => {
  it('ships all eight JPEG backgrounds with usable file sizes', () => {
    for (const name of SCENES) {
      const file = path.join(process.cwd(), 'public', 'scenes', `${name}.jpg`);
      expect(fs.existsSync(file), `${name}.jpg should exist`).toBe(true);
      const bytes = fs.readFileSync(file);
      expect(bytes.length).toBeGreaterThan(20_000);
      expect(bytes[0]).toBe(0xff);
      expect(bytes[1]).toBe(0xd8);
    }
  });

  it('lists every scene in the service worker precache', () => {
    const sw = fs.readFileSync(path.join(process.cwd(), 'public', 'sw.js'), 'utf8');
    for (const name of SCENES) expect(sw, `${name} should be precached`).toContain(`'${name}'`);
    expect(sw).toContain('./scenes/${name}.jpg');
  });
});
