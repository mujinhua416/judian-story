import { describe, expect, it } from 'vitest';
import {
  CUSTOM_THEME_DEFAULT, THEME_PRESETS, buildThemeTokens, contrastRatio, defaultThemeSettings, getThemeColors, luminance,
  normalizeThemeColor, softenToLightBackground, suggestInkFor,
} from './theme';

describe('theme workshop', () => {
  it('normalizes custom colors and keeps preset tokens sane', () => {
    expect(normalizeThemeColor('#ABC', '#000000')).toBe('#aabbcc');
    expect(normalizeThemeColor('not-a-color', '#123456')).toBe('#123456');
    expect(defaultThemeSettings().id).toBe('paper');
    expect(buildThemeTokens(defaultThemeSettings())).toEqual({});
    const sakura = THEME_PRESETS.find((preset) => preset.id === 'sakura')!;
    const tokens = buildThemeTokens({ id: 'sakura', custom: CUSTOM_THEME_DEFAULT });
    expect(tokens['--paper']).toBe(sakura.colors.bg);
    expect(tokens['--ink']).toBe(sakura.colors.ink);
    expect(tokens['--lime']).toBe(sakura.colors.accent);
    expect(tokens['--lime-soft']).not.toBe(tokens['--card']);
    expect(getThemeColors({ id: 'custom', custom: { bg: '#ffffff', ink: '#111111', accent: '#ff0000' } })['bg']).toBe('#ffffff');
  });

  it('measures contrast and keeps custom backgrounds light enough to read', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#777777', '#ffffff')).toBeLessThan(4.5);
    expect(suggestInkFor('#fff3e4')).toBe('#1f241f');
    const softened = softenToLightBackground('#000000');
    expect(luminance(softened)).toBeGreaterThanOrEqual(0.62);
    expect(softened).toMatch(/^#[0-9a-f]{6}$/);
    expect(luminance(softenToLightBackground('#fff3e4'))).toBeGreaterThan(0.62);
  });
});
