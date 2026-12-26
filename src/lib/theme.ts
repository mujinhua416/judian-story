export type ThemeId = 'paper' | 'sakura' | 'sea' | 'lavender' | 'custom';
export type ThemeMode = 'light';


export interface ThemeColors { bg: string; ink: string; accent: string; }
export interface CustomTheme { bg: string; ink: string; accent: string; }
export interface ThemeSettings { id: ThemeId; custom: CustomTheme; }
export interface ThemePreset { id: Exclude<ThemeId, 'custom'>; name: string; subtitle: string; mode: ThemeMode; colors: ThemeColors; badge?: string; }

export const THEME_STORAGE_KEY = 'judian.theme.v1';
export const CUSTOM_THEME_DEFAULT: CustomTheme = { bg: '#fff3e4', ink: '#33291f', accent: '#e5a85f' };

export const THEME_PRESETS: ThemePreset[] = [
  { id: 'paper', name: '暮色书页', subtitle: '经典 · 墨绿与暖金', mode: 'light', colors: { bg: '#f5f1e7', ink: '#1c2923', accent: '#c8d5b5' }, badge: '默认' },
  { id: 'sakura', name: '樱花信笺', subtitle: '放学后的一封粉色信', mode: 'light', colors: { bg: '#fbf1ef', ink: '#35262b', accent: '#e7a0ae' } },
  { id: 'sea', name: '海盐汽水', subtitle: '薄荷、海风与冰汽水', mode: 'light', colors: { bg: '#eef6f3', ink: '#173330', accent: '#93cfc4' } },
  { id: 'lavender', name: '紫藤晚风', subtitle: '校刊社窗边的暮色', mode: 'light', colors: { bg: '#f4f0fa', ink: '#2b253b', accent: '#b7a4dd' } },
];

export const CUSTOM_THEME_IDEAS: { name: string; colors: CustomTheme }[] = [
  { name: '蜜桃苏打', colors: { bg: '#fff0f3', ink: '#3a2830', accent: '#e88fa4' } },
  { name: '青柠气泡', colors: { bg: '#f3f8e9', ink: '#26331f', accent: '#b7d879' } },
  { name: '海盐薄荷', colors: { bg: '#ecf6f7', ink: '#1d3338', accent: '#8bcbd3' } },
  { name: '葡萄汽水', colors: { bg: '#f5effb', ink: '#2f2640', accent: '#b79be5' } },
  { name: '奶油杏仁', colors: { bg: '#fff6ea', ink: '#35291f', accent: '#e5b77d' } },
];

const TOKEN_KEYS = [
  '--paper', '--paper-deep', '--card', '--ink', '--ink-2', '--solid', '--line', '--line-strong', '--muted', '--muted-light',
  '--lime', '--lime-soft', '--lime-deep', '--coral', '--coral-soft', '--coral-deep', '--sky', '--sky-soft', '--sky-deep',
  '--violet', '--violet-soft', '--violet-deep', '--yellow', '--yellow-soft', '--yellow-deep', '--danger',
];

function clampByte(value: number): number { return Math.max(0, Math.min(255, Math.round(value))); }
function parseHex(input: string): [number, number, number] | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(input).trim());
  if (!match) return null;
  let hex = match[1];
  if (hex.length === 3) hex = hex.split('').map((char) => char + char).join('');
  return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
}
function toHex(rgb: [number, number, number]): string { return `#${rgb.map((value) => clampByte(value).toString(16).padStart(2, '0')).join('')}`; }
export function normalizeThemeColor(input: unknown, fallback: string): string {
  const parsed = parseHex(String(input ?? ''));
  return parsed ? toHex(parsed) : fallback;
}
function mix(a: string, b: string, amountOfB: number): string {
  const first = parseHex(a) ?? [0, 0, 0]; const second = parseHex(b) ?? [255, 255, 255];
  const weight = Math.max(0, Math.min(1, amountOfB));
  return toHex([first[0] + (second[0] - first[0]) * weight, first[1] + (second[1] - first[1]) * weight, first[2] + (second[2] - first[2]) * weight]);
}
function alpha(hex: string, value: number): string { const rgb = parseHex(hex) ?? [22, 33, 27]; return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${value})`; }
export function luminance(hex: string): number {
  const rgb = parseHex(hex) ?? [255, 255, 255];
  const channels = rgb.map((value) => { const c = value / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
export function contrastRatio(first: string, second: string): number {
  const a = luminance(first); const b = luminance(second);
  const lighter = Math.max(a, b); const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}
export function suggestInkFor(bg: string): string { return luminance(bg) < 0.42 ? '#f6f0e3' : '#1f241f'; }

/** 自定义主题只开放浅色背景：把过暗的选色柔和地调亮，保证所有页面文字可读。 */
export function softenToLightBackground(input: string): string {
  let color = normalizeThemeColor(input, CUSTOM_THEME_DEFAULT.bg);
  let tries = 0;
  while (luminance(color) < 0.62 && tries < 12) { color = mix(color, '#ffffff', 0.25); tries += 1; }
  return color;
}

export function defaultThemeSettings(): ThemeSettings { return { id: 'paper', custom: { ...CUSTOM_THEME_DEFAULT } }; }

export function loadTheme(): ThemeSettings {
  try {
    if (typeof window === 'undefined') return defaultThemeSettings();
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return defaultThemeSettings();
    const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
    const validIds: ThemeId[] = ['paper', 'sakura', 'sea', 'lavender', 'custom'];
    const id = validIds.includes(parsed.id as ThemeId) ? parsed.id as ThemeId : 'paper';
    const custom = parsed.custom && typeof parsed.custom === 'object' ? parsed.custom : CUSTOM_THEME_DEFAULT;
    return { id, custom: { bg: normalizeThemeColor(custom.bg, CUSTOM_THEME_DEFAULT.bg), ink: normalizeThemeColor(custom.ink, CUSTOM_THEME_DEFAULT.ink), accent: normalizeThemeColor(custom.accent, CUSTOM_THEME_DEFAULT.accent) } };
  } catch { return defaultThemeSettings(); }
}

export function saveTheme(settings: ThemeSettings): ThemeSettings {
  const next: ThemeSettings = { id: settings.id, custom: { bg: normalizeThemeColor(settings.custom.bg, CUSTOM_THEME_DEFAULT.bg), ink: normalizeThemeColor(settings.custom.ink, CUSTOM_THEME_DEFAULT.ink), accent: normalizeThemeColor(settings.custom.accent, CUSTOM_THEME_DEFAULT.accent) } };
  try { if (typeof window !== 'undefined') window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

export function getThemeColors(settings: ThemeSettings): ThemeColors {
  if (settings.id === 'custom') return settings.custom;
  return THEME_PRESETS.find((preset) => preset.id === settings.id)?.colors ?? THEME_PRESETS[0].colors;
}

export function isThemeDark(_settings: ThemeSettings): boolean { return false; }

export function buildThemeTokens(settings: ThemeSettings): Record<string, string> {
  if (settings.id === 'paper') return {};
  const { bg, ink, accent } = getThemeColors(settings);
  const card = mix(bg, '#ffffff', 0.62);
  const paperDeep = mix(bg, ink, 0.055);
  const ink2 = mix(ink, bg, 0.14);
  const muted = mix(ink, bg, 0.4);
  const mutedLight = mix(ink, bg, 0.56);
  const limeSoft = mix(bg, accent, 0.16);
  const limeDeep = mix(accent, ink, 0.46);
  return {
    '--paper': bg, '--paper-deep': paperDeep, '--card': card, '--ink': ink, '--ink-2': ink2, '--solid': ink,
    '--line': alpha(ink, 0.14), '--line-strong': alpha(ink, 0.29),
    '--muted': muted, '--muted-light': mutedLight,
    '--lime': accent, '--lime-soft': limeSoft, '--lime-deep': limeDeep,
  };
}

export function applyTheme(settings: ThemeSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const key of TOKEN_KEYS) root.style.removeProperty(key);
  const tokens = buildThemeTokens(settings);
  for (const [key, value] of Object.entries(tokens)) root.style.setProperty(key, value);
  root.dataset.theme = settings.id;
  root.dataset.themeMode = 'light';
  root.style.colorScheme = 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', settings.id === 'paper' ? '#1e2d26' : getThemeColors(settings).bg);
}

export function initTheme(): ThemeSettings {
  const settings = loadTheme();
  applyTheme(settings);
  return settings;
}
