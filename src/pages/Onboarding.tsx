import { useState } from 'react';
import { ArrowRight, Check, Heart, Languages, Mic, ShieldCheck, Sparkles } from 'lucide-react';
import { BrandMark } from '../components/Logo';
import { CharacterSprite } from '../components/CharacterSprite';
import { useProgress } from '../lib/useProgress';
import { navigate } from '../lib/router';

const GOALS = [
  { xp: 30, title: '轻松开场', sub: '约 10 分钟 / 天' },
  { xp: 60, title: '标准排练', sub: '约 20 分钟 / 天' },
  { xp: 100, title: '热血冲刺', sub: '约 30 分钟 / 天' },
];

const CAST = [
  { who: 'zhixia' as const, name: '林知夏', line: '“Not bad.”', tag: '社长 · 发音担当' },
  { who: 'yuan' as const, name: '周予安', line: '“先开口！”', tag: 'DJ · 气氛担当' },
  { who: 'suyao' as const, name: '苏遥', line: '“慢慢读。”', tag: '编辑 · 阅读担当' },
];

export function Onboarding() {
  const { actions } = useProgress();
  const [name, setName] = useState('小满');
  const [goal, setGoal] = useState(60);
  const [step, setStep] = useState<'welcome' | 'profile'>('welcome');

  const start = () => {
    actions.completeOnboarding({ name: name.trim() || '小满', dailyGoal: goal });
    navigate('/home');
  };

  if (step === 'welcome') {
    return (
      <main className="onboarding-screen onboarding-welcome">
        <div className="onboarding-sun" aria-hidden="true" /><div className="onboarding-grid" aria-hidden="true" />
        <header className="onboarding-brand"><BrandMark size={36} /><div><strong>句点物语</strong><span>放课后的英语社</span></div><span className="ono-tag">English Club · 304</span></header>
        <section className="ono-hero">
          <p className="eyebrow"><span className="live-dot" /> 一部可以玩的校园英语视觉小说</p>
          <h1>这一次，<br /><em>英语</em>不是作业，<br />是<span className="marker">故事</span>。</h1>
          <p className="ono-lead">转学第一天，你误打误撞推开了旧教学楼 304 的门。距离校园英语节还有 14 天——三位性格迥异的社团伙伴，一份快要被取消的企划，还有一句等你亲口说出的英文。</p>
          <div className="ono-actions">
            <button className="btn btn-ink btn-wide btn-lg" onClick={() => setStep('profile')}>推开 304 的门 <ArrowRight size={20} /></button>
            <button className="text-link" onClick={() => setStep('profile')}>先看看要准备什么 <span>→</span></button>
          </div>
        </section>
        <section className="ono-cast" aria-label="英语社的三位伙伴">
          {CAST.map((person, i) => (
            <button key={person.who} className={`ono-cast-card cast-${i + 1}`} onClick={() => setStep('profile')} aria-label={`${person.name}，${person.tag}`}>
              <div className="ono-cast-art"><CharacterSprite who={person.who} expression={i === 0 ? 'neutral' : i === 1 ? 'smile' : 'shy'} /></div>
              <div className="ono-cast-label"><strong>{person.name}</strong><span>{person.line}</span></div>
            </button>
          ))}
          <div className="ono-sticker"><Sparkles size={15} /> 3 条路线</div>
        </section>
        <ul className="ono-points">
          <li><Languages size={16} /> 中译英 · 逐块精讲</li>
          <li><Mic size={16} /> 实时跟读 · 开口对戏</li>
          <li><Heart size={16} /> 选择会改变你们的默契</li>
        </ul>
        <footer className="ono-foot"><ShieldCheck size={14} /> 完全免费 · 开源 · 无广告 · 无需注册<br />所有进度只存在你的设备上</footer>
      </main>
    );
  }

  return (
    <main className="onboarding-screen onboarding-setup">
      <header className="setup-top"><button className="text-link" onClick={() => setStep('welcome')}><span>←</span> 返回</button><span className="ono-tag">社团登记 · 1 / 1</span></header>
      <section className="setup-head">
        <p className="eyebrow"><Sparkles size={14} /> 入社登记表</p>
        <h1>欢迎入社，<br /><em>未来的英语社成员。</em></h1>
        <p>没有考试，没有排名。只有故事、一点点心动，和每天比昨天更敢开口的你。</p>
      </section>
      <section className="setup-form">
        <label className="field">
          <span className="field-label">社团登记册上，你的名字是？</span>
          <div className="name-input-wrap"><span className="name-prefix">我叫</span><input value={name} maxLength={10} onChange={(event) => setName(event.target.value)} placeholder="小满" aria-label="你的名字" autoComplete="off" /><span className="name-suffix">同学</span></div>
        </label>
        <fieldset className="goal-field">
          <legend className="field-label">每天想在英语社待多久？</legend>
          <div className="goal-options">
            {GOALS.map((item) => (
              <button key={item.xp} type="button" className={`goal-option ${goal === item.xp ? 'active' : ''}`} onClick={() => setGoal(item.xp)} aria-pressed={goal === item.xp}>
                <span className="goal-radio">{goal === item.xp ? <Check size={14} /> : null}</span>
                <span><strong>{item.title}</strong><small>{item.sub}</small></span>
                <em>{item.xp} XP</em>
              </button>
            ))}
          </div>
        </fieldset>
      </section>
      <button className="btn btn-lime btn-wide btn-lg setup-cta" onClick={start}>登记入社，开始故事 <ArrowRight size={20} /></button>
      <p className="setup-note"><ShieldCheck size={13} /> 不需要手机号或邮箱。入社后可在「人物工坊」换形象、给伙伴改名。</p>
    </main>
  );
}