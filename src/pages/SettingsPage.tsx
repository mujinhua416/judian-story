import { useEffect, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Download, Heart, Info, Palette, RotateCcw, Save, Settings2, ShieldCheck, Smartphone, Sparkles, Trash2, UserRound, Volume2 } from 'lucide-react';
import { BottomSheet } from '../components/BottomSheet';
import { useProgress } from '../lib/useProgress';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import { engineLabel, loadEngineConfig } from '../lib/translator';
import { isNativeMobileShell } from '../lib/speech';
import type { Accent } from '../types';
import { THEME_PRESETS, getThemeColors, loadTheme } from '../lib/theme';
import { SUPPORT_URL } from '../data/support';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const GOALS = [
  { xp: 30, title: '轻松开场', sub: '约 10 分钟' },
  { xp: 60, title: '标准排练', sub: '约 20 分钟' },
  { xp: 100, title: '热血冲刺', sub: '约 30 分钟' },
];

export function SettingsPage() {
  const { state, actions } = useProgress();
  const toast = useToast();
  const [name, setName] = useState(state.profile.name);
  const [goal, setGoal] = useState(state.profile.dailyGoal);
  const [accent, setAccent] = useState<Accent>(state.profile.accent);
  const [rate, setRate] = useState(state.profile.speechRate);
  const [resetKind, setResetKind] = useState<'learning' | 'everything' | null>(null);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const nativeShell = isNativeMobileShell();
  const engine = loadEngineConfig();
  const theme = loadTheme();
  const themeColors = getThemeColors(theme);
  const themeName = theme.id === 'custom' ? '自定义主题' : (THEME_PRESETS.find((preset) => preset.id === theme.id)?.name ?? '暮色书页');
  const changed = name.trim() !== state.profile.name || goal !== state.profile.dailyGoal || accent !== state.profile.accent || Math.abs(rate - state.profile.speechRate) > 0.001;

  useEffect(() => {
    const handler = (event: Event) => { event.preventDefault(); setInstallEvent(event as InstallPromptEvent); };
    window.addEventListener('beforeinstallprompt', handler);
    try { setStandalone(window.matchMedia('(display-mode: standalone)').matches); } catch { /* ignore */ }
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const save = () => {
    actions.updateProfile({ name: name.trim() || state.profile.name, dailyGoal: goal, accent, speechRate: rate });
    toast('偏好设置已保存', 'success');
  };

  const install = async () => {
    if (nativeShell) { toast('你正在使用安卓 App 版，无需再安装。'); return; }
    if (standalone) { toast('已经安装到桌面，可以直接从主屏幕打开。'); return; }
    if (!installEvent) { toast('在浏览器菜单里选择「安装应用」或「添加到主屏幕」即可。'); return; }
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    setInstallEvent(null);
    toast(choice.outcome === 'accepted' ? '正在安装到手机，之后可以离线学习。' : '好的，随时可以从浏览器菜单安装。');
  };

  const confirmReset = () => {
    if (resetKind === 'learning') { actions.resetLearning(); toast('学习进度已清空，档案保留。'); setResetKind(null); navigate('/home'); }
    else if (resetKind === 'everything') { actions.resetEverything(); setResetKind(null); navigate('/home'); }
  };

  return (
    <div className="settings-page page-enter">
      <div className="lesson-topbar"><button className="icon-btn" onClick={() => navigate('/me')} aria-label="返回我的主页"><ArrowLeft size={21} /></button><span>设置 · 我的档案</span><span className="lesson-done-pill ghost">v1.0.1</span></div>
      <div className="settings-body page-pad">
        <header className="settings-head"><p className="eyebrow"><Settings2 size={13} /> SETTINGS</p><h1>调成你喜欢的样子。</h1><p>这些设置只影响这台设备上的体验，随时可以改。</p></header>

        <section className="settings-card theme-entry-card">
          <div className="settings-card-head"><span className="settings-icon tone-violet"><Palette size={19} /></span><div><h2>外观主题</h2><p>当前：{themeName}。换主题只改界面，不会动你的学习进度。</p></div></div>
          <button type="button" className="theme-entry-btn" onClick={() => navigate('/theme')}>
            <span className="theme-entry-swatches" aria-hidden="true"><i style={{ background: themeColors.bg }} /><i style={{ background: themeColors.accent }} /><i style={{ background: themeColors.ink }} /></span>
            <span className="theme-entry-copy"><strong>打开主题工坊</strong><small>暮色书页 / 樱花信笺 / 海盐汽水 / 紫藤晚风 / 自定义</small></span>
            <ChevronRight size={18} />
          </button>
        </section>

        <section className="settings-card">
          <div className="settings-card-head"><span className="settings-icon tone-lime"><Sparkles size={19} /></span><div><h2>我的档案</h2><p>故事里的伙伴会这样称呼你。</p></div></div>
          <label className="field"><span className="field-label">昵称</span><input className="settings-input" value={name} maxLength={10} onChange={(event) => setName(event.target.value)} placeholder="你的名字" autoComplete="off" /></label>
          <fieldset className="goal-field"><legend className="field-label">每日经验目标</legend><div className="goal-options compact">
            {GOALS.map((item) => <button type="button" key={item.xp} className={`goal-option ${goal === item.xp ? 'active' : ''}`} onClick={() => setGoal(item.xp)} aria-pressed={goal === item.xp}><span className="goal-radio">{goal === item.xp ? <Check size={13} /> : null}</span><span><strong>{item.title}</strong><small>{item.sub}</small></span><em>{item.xp} XP</em></button>)}
          </div></fieldset>
          <div className="settings-row"><div><strong>默认英语口音</strong><p>朗读示范和跟读识别都会用这个口音。</p></div><div className="accent-toggle"><button type="button" className={accent === 'en-US' ? 'active' : ''} onClick={() => setAccent('en-US')}>美式 US</button><button type="button" className={accent === 'en-GB' ? 'active' : ''} onClick={() => setAccent('en-GB')}>英式 UK</button></div></div>
          <label className="field slider-field"><span className="field-label">角色朗读语速 <em>{rate.toFixed(2)}×</em></span><input type="range" min="0.6" max="1.2" step="0.05" value={rate} onChange={(event) => setRate(Number(event.target.value))} /><div className="slider-scale"><span>慢一点 0.6×</span><span>标准 0.9×</span><span>快一点 1.2×</span></div></label>
          <button className="btn btn-primary btn-wide" onClick={save} disabled={!changed}><Save size={17} /> 保存设置</button>
          <button className="btn btn-ghost btn-wide" style={{ marginTop: 9 }} onClick={() => navigate('/studio')}><UserRound size={17} /> 打开人物工坊 · 形象与伙伴名字</button>
        </section>

        <section className="settings-card simple-link-card">
          <div className="settings-card-head"><span className="settings-icon tone-sky"><Volume2 size={19} /></span><div><h2>翻译与拆句引擎</h2><p>当前：{engineLabel(engine)}。免费公共翻译是默认选项；也可以接入自己的 AI。</p></div></div>
          <button className="btn btn-ghost btn-wide" onClick={() => navigate('/lab')}>去拆句台，点右上角引擎按钮配置 <ChevronRight size={17} /></button>
        </section>

        <section className="settings-card install-card">
          <div className="settings-card-head"><span className="settings-icon tone-coral"><Smartphone size={19} /></span><div><h2>{nativeShell ? '安卓 App 版' : '安装到手机'}</h2><p>{nativeShell ? '你正在使用安卓 App 版：故事、课程、场景与立绘都打包在应用内，可以像普通应用一样全屏使用。' : '句点是一个 PWA。装到主屏幕后可以像 App 一样全屏打开，核心课程与故事可离线使用。'}</p></div></div>
          <button className="btn btn-ink btn-wide" onClick={install} disabled={nativeShell}><Download size={17} /> {nativeShell ? '已作为安卓 App 运行' : (standalone ? '已安装到桌面' : '安装 / 添加到主屏幕')}</button>
          <p className="settings-hint">{nativeShell ? '朗读与跟读识别由系统语音服务提供；首次使用跟读时会请求麦克风授权。' : '如果没有弹出安装提示：iPhone 用 Safari 的「分享 → 添加到主屏幕」；Android Chrome 用菜单里的「安装应用」。'}</p>
        </section>

        <section className="settings-card support-card">
          <div className="settings-card-head"><span className="settings-icon tone-coral"><Heart size={19} /></span><div><h2>支持句点物语</h2><p>如果它让英语多了一点温度，欢迎请作者喝一杯无酒精特调。赞助完全自愿，不解锁任何功能。</p></div></div>
          <a className="btn btn-ink btn-wide support-cta" href={SUPPORT_URL}><Heart size={17} /> 去爱发电支持句点</a>
          <p className="settings-hint">爱发电会打开外部网页 / 应用。支持会优先用于原创剧情与美术、语音与服务器、测试设备；未成年人请在监护人同意下支持。详细说明见 docs/SUPPORT.md。</p>
        </section>

        <section className="settings-card danger-card">
          <div className="settings-card-head"><span className="settings-icon tone-yellow"><RotateCcw size={19} /></span><div><h2>重置与重新开始</h2><p>进度只存在这台设备。清除数据后无法恢复。</p></div></div>
          <button className="settings-danger-row" onClick={() => setResetKind('learning')}><span><strong>清空学习进度</strong><small>经验、故事、错题、收藏清零；保留昵称和设置</small></span><ChevronRight size={18} /></button>
          <button className="settings-danger-row" onClick={() => setResetKind('everything')}><span><strong>重新走一遍新手引导</strong><small>清空全部数据，回到序章之前</small></span><ChevronRight size={18} /></button>
        </section>

        <section className="about-card">
          <div className="about-mark"><ShieldCheck size={22} /></div>
          <div><h2>免费、开源，没有隐藏收费</h2><p>句点物语以 MIT License 开源。没有广告、没有内购、没有 VIP。所有学习进度只保存在这台设备上，不需要账号，也不会上传到句点的服务器。</p><p className="about-small"><Info size={13} /> 翻译功能需要联网；使用免费公共翻译时，文本会发送给 MyMemory。AI 引擎的 Key 也只存储在本机。</p></div>
        </section>

        <p className="fineprint center">句点物语 · 放课后的英语社 · v1.0.1</p>
      </div>

      <BottomSheet open={resetKind !== null} onClose={() => setResetKind(null)} title={resetKind === 'learning' ? '清空学习进度？' : '重新开始整段故事？'}>
        <div className="reset-confirm">
          <span className="reset-icon"><Trash2 size={26} /></span>
          <p>{resetKind === 'learning' ? '你的经验、故事进度、羁绊、错题、收藏和生词都会清空。昵称、每日目标和发音设置会保留。' : '所有学习进度和档案都会清空，包括昵称。你会回到新手引导，重新推开 304 的门。'}</p>
          <p className="reset-warning">此操作无法撤销。</p>
          <div className="reset-actions"><button className="btn btn-ghost btn-wide" onClick={() => setResetKind(null)}>先不重置</button><button className="btn btn-danger btn-wide" onClick={confirmReset}>{resetKind === 'learning' ? '清空进度' : '全部清空并重新开始'}</button></div>
        </div>
      </BottomSheet>
    </div>
  );
}