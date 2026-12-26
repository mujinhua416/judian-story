import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Info, Palette, RotateCcw, Sparkles } from 'lucide-react';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import {
  CUSTOM_THEME_DEFAULT, CUSTOM_THEME_IDEAS, THEME_PRESETS, applyTheme, contrastRatio, getThemeColors,
  loadTheme, saveTheme, softenToLightBackground, suggestInkFor, type CustomTheme, type ThemeId, type ThemeSettings,
} from '../lib/theme';

export function ThemePage() {
  const toast = useToast();
  const [settings, setSettings] = useState<ThemeSettings>(() => loadTheme());
  const custom = settings.custom;
  const ratio = contrastRatio(custom.bg, custom.ink);

  const persist = (next: ThemeSettings) => {
    const saved = saveTheme(next);
    setSettings(saved);
    applyTheme(saved);
  };

  const choosePreset = (id: Exclude<ThemeId, 'custom'>) => {
    const next = THEME_PRESETS.find((preset) => preset.id === id);
    persist({ ...settings, id });
    if (next) toast(`已换成「${next.name}」`, 'success');
  };

  const chooseCustom = () => {
    if (settings.id === 'custom') return;
    persist({ ...settings, id: 'custom' });
    toast('已进入自定义主题，往下调三种颜色吧。', 'success');
  };

  const updateCustom = (key: keyof CustomTheme, value: string) => {
    let nextColor = value;
    if (key === 'bg') {
      const safe = softenToLightBackground(value);
      if (safe !== value) {
        nextColor = safe;
        toast('为保证全站清晰，自定义主题只支持浅色背景，已帮你把背景调亮。');
      }
    }
    persist({ ...settings, id: 'custom', custom: { ...settings.custom, [key]: nextColor } });
  };

  const useIdea = (colors: CustomTheme, name: string) => {
    persist({ ...settings, id: 'custom', custom: { ...colors } });
    toast(`已套用「${name}」配色`, 'success');
  };

  const fixContrast = () => {
    persist({ ...settings, id: 'custom', custom: { ...settings.custom, ink: suggestInkFor(settings.custom.bg) } });
    toast('已把文字色调成对比更清晰的颜色。', 'success');
  };

  const resetCustom = () => {
    persist({ ...settings, id: 'custom', custom: { ...CUSTOM_THEME_DEFAULT } });
    toast('已恢复默认的自定义配色。');
  };

  const activePresetName = settings.id === 'custom' ? '自定义主题' : (THEME_PRESETS.find((preset) => preset.id === settings.id)?.name ?? '暮色书页');
  const activeColors = getThemeColors(settings);

  return (
    <div className="theme-page page-enter">
      <div className="lesson-topbar">
        <button className="icon-btn" onClick={() => navigate('/settings')} aria-label="返回设置"><ArrowLeft size={21} /></button>
        <span>主题工坊 · 给句点换个天气</span>
        <span className="lesson-done-pill ghost">自动保存</span>
      </div>

      <div className="theme-body page-pad">
        <header className="theme-head">
          <p className="eyebrow"><Palette size={13} /> APPEARANCE · 主题</p>
          <h1>把句点，换成你的颜色。</h1>
          <p>选一个现成的主题，或者自己调三种颜色。换主题只改界面，不会动你的学习进度与故事。</p>
        </header>

        <section className="theme-current" aria-label="当前主题预览">
          <div className="theme-current-copy">
            <span className="eyebrow"><Sparkles size={12} /> 现在使用的是</span>
            <strong>{activePresetName}</strong>
            <small>背景、卡片、按钮、底部导航都会一起变色；故事画面与插画保持不变。</small>
          </div>
          <div className="theme-current-swatches" aria-hidden="true">
            <i style={{ background: activeColors.bg }} /><i style={{ background: activeColors.accent }} /><i style={{ background: activeColors.ink }} />
          </div>
          <div className="theme-mini-card" aria-hidden="true">
            <span>Tonight&apos;s note</span>
            <strong>Small steps, every day.</strong>
            <em>今天也来 304 坐坐吧。</em>
            <span className="theme-mini-cta">开始聊天 <ArrowRight size={12} /></span>
          </div>
        </section>

        <section className="theme-section">
          <div className="theme-section-head"><h2>选一个主题</h2><span>{THEME_PRESETS.length} 个预设 · 点一下即刻生效</span></div>
          <div className="theme-grid">
            {THEME_PRESETS.map((preset) => {
              const active = settings.id === preset.id;
              return (
                <button type="button" key={preset.id} className={`theme-card ${active ? 'active' : ''}`} onClick={() => choosePreset(preset.id)} aria-pressed={active}>
                  <span className="theme-card-art" style={{ background: preset.colors.bg, color: preset.colors.ink, borderColor: preset.colors.ink }}>
                    <i style={{ background: preset.colors.accent }} /><b style={{ background: preset.colors.ink }} /><em style={{ background: preset.colors.bg }} />
                  </span>
                  <strong>{preset.name}</strong><small>{preset.subtitle}</small>
                  {preset.badge ? <em className="theme-badge">{preset.badge}</em> : null}
                  {active ? <span className="theme-check"><Check size={13} /></span> : null}
                </button>
              );
            })}
            <button type="button" className={`theme-card theme-card-custom ${settings.id === 'custom' ? 'active' : ''}`} onClick={chooseCustom} aria-pressed={settings.id === 'custom'}>
              <span className="theme-card-art theme-custom-art" style={{ background: `linear-gradient(135deg, ${custom.bg} 0 58%, ${custom.accent} 58% 100%)`, color: custom.ink }}><span>Aa</span></span>
              <strong>自定义主题</strong><small>用你自己的三种颜色</small>
              {settings.id === 'custom' ? <span className="theme-check"><Check size={13} /></span> : null}
            </button>
          </div>
        </section>

        <section className="theme-editor" aria-label="自定义主题编辑">
          <div className="theme-section-head"><h2>调一个只属于你的主题</h2><span>即时预览 · 自动保存</span></div>
          <div className={`theme-editor-card ${settings.id === 'custom' ? 'is-active' : ''}`}>
            <div className="theme-live-preview" style={{ background: custom.bg, color: custom.ink, borderColor: `${custom.ink}33` }}>
              <span>PREVIEW · 今晚的便签</span>
              <strong>“The best part of today was talking to you.”</strong>
              <p>今天最棒的部分，是和你说了说话。</p>
              <em style={{ background: custom.accent, color: custom.ink }}>保存今天的句子 <ArrowRight size={13} /></em>
            </div>

            <div className="theme-color-grid">
              <label className="theme-color-field">
                <span>背景色</span>
                <span className="theme-color-input"><input type="color" value={custom.bg} onChange={(event) => updateCustom('bg', event.target.value)} aria-label="自定义背景色" /><em>{custom.bg.toUpperCase()}</em></span>
              </label>
              <label className="theme-color-field">
                <span>文字色</span>
                <span className="theme-color-input"><input type="color" value={custom.ink} onChange={(event) => updateCustom('ink', event.target.value)} aria-label="自定义文字色" /><em>{custom.ink.toUpperCase()}</em></span>
              </label>
              <label className="theme-color-field">
                <span>主色 / 强调色</span>
                <span className="theme-color-input"><input type="color" value={custom.accent} onChange={(event) => updateCustom('accent', event.target.value)} aria-label="自定义主色" /><em>{custom.accent.toUpperCase()}</em></span>
              </label>
            </div>

            <div className="theme-ideas">
              <span>没有灵感？先挑一个颜色组合：</span>
              <div className="theme-idea-row">
                {CUSTOM_THEME_IDEAS.map((idea) => (
                  <button type="button" key={idea.name} className="theme-idea" onClick={() => useIdea(idea.colors, idea.name)}>
                    <span className="theme-idea-dots" aria-hidden="true"><i style={{ background: idea.colors.bg }} /><i style={{ background: idea.colors.ink }} /><i style={{ background: idea.colors.accent }} /></span>{idea.name}
                  </button>
                ))}
              </div>
            </div>

            <div className={`theme-contrast ${ratio >= 4.5 ? 'is-good' : 'is-warn'}`}>
              <span>文字对比度 <strong>{ratio.toFixed(1)} : 1</strong></span>
              {ratio >= 4.5 ? <em>清晰可读</em> : <em>对比偏低，可能看不清</em>}
              {ratio < 4.5 ? <button type="button" onClick={fixContrast}>自动调整文字色</button> : null}
            </div>

            <div className="theme-editor-actions">
              <button type="button" className="btn btn-ghost" onClick={resetCustom}><RotateCcw size={14} /> 恢复默认配色</button>
              <button type="button" className="btn btn-primary" onClick={() => { persist({ ...settings, id: 'custom' }); toast('自定义主题已应用。', 'success'); }}><Check size={15} /> 使用这个主题</button>
            </div>
          </div>
        </section>

        <p className="theme-note"><Info size={13} /> <span>主题只保存在这台设备（<code>judian.theme.v1</code>），不会改变学习进度，也不会同步到其他设备。为了保证全站清晰可读，自定义主题目前只开放浅色背景；改主题不消耗 XP，放心反复试。</span></p>
      </div>
    </div>
  );
}
