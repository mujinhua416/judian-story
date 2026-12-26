import { useMemo } from 'react';
import { ArrowRight, AudioLines, BookOpenText, Check, ChevronRight, Circle, Flame, Gamepad2, Gift, GlassWater, GraduationCap, Languages, Lock, ScanText, Sparkles, Volume2 } from 'lucide-react';
import { Logo } from '../components/Logo';
import { CharacterSprite } from '../components/CharacterSprite';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { SceneBackdrop } from '../components/SceneBackdrop';
import { ProgressRing } from '../components/ProgressRing';
import { useProgress } from '../lib/useProgress';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import { greeting } from '../lib/date';
import { getDailyChest, getDailyQuests, type Quest } from '../lib/progressStore';
import { getChapterStatus, getHomeStoryTarget, getRouteInfo, orderedChapters, chapterLead, isChapterUnlocked } from '../lib/storyEngine';
import { dailyQuotes } from '../data/sentenceExamples';
import { exercises } from '../data/exercises';
import { units } from '../data/courses';
import { speak, speechSynthesisSupported } from '../lib/speech';
import type { StoryChapter } from '../types';

const QUEST_PATHS: Record<Quest['id'], string> = { sentence: '/lab', voice: '/voice', correct: '/practice/daily' };

function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date.getTime() - start.getTime()) / 86400000);
}

function ChapterCard({ chapter, state, onOpen }: { chapter: StoryChapter; state: ReturnType<typeof useProgress>['state']; onOpen: (chapter: StoryChapter) => void }) {
  const status = getChapterStatus(state, chapter);
  const locked = status === 'locked';
  const route = state.story.route ? getRouteInfo(state.story.route) : undefined;
  const statusLabel = status === 'done' ? '已读' : status === 'in-progress' ? '读到一半' : status === 'available' ? '可阅读' : '未解锁';
  const routeLabel = chapter.order >= 2 && route ? route.label : '主线';
  return (
    <button type="button" className={`chapter-card tone-${chapter.color} ${locked ? 'is-locked' : ''}`} onClick={() => onOpen(chapter)} disabled={locked} aria-label={`${chapter.label} ${chapter.title}，${statusLabel}`}>
      <div className="chapter-card-top"><span>{chapter.label}</span>{locked ? <Lock size={14} /> : status === 'done' ? <Check size={15} /> : <span className="chapter-dot" />}</div>
      <strong>{chapter.title}</strong>
      <div className="chapter-card-foot"><span>{routeLabel}</span><span>{statusLabel}</span></div>
    </button>
  );
}

export function HomePage() {
  const { state, actions } = useProgress();
  const toast = useToast();
  const target = getHomeStoryTarget(state);
  const quests = getDailyQuests(state);
  const chest = getDailyChest(state);
  const doneCount = quests.filter((quest) => quest.done).length;
  const quote = dailyQuotes[dayOfYear(new Date()) % dailyQuotes.length];
  const totalLessons = useMemo(() => units.reduce((sum, unit) => sum + unit.lessons.length, 0), []);
  const firstName = state.profile.name || '同学';
  const completed = state.story.completedChapters.length;
  const heroChapter = target?.chapter;
  const heroLead = heroChapter ? chapterLead(state, heroChapter) : 'zhixia';
  const heroRoute = heroChapter && heroChapter.order >= 2 ? getRouteInfo(state.story.route) : undefined;

  const openChapter = (chapter: StoryChapter) => {
    if (!isChapterUnlocked(state, chapter)) return;
    navigate(`/story/${chapter.id}`);
  };

  const claimChest = () => {
    const result = actions.claimChest();
    if (result.ok) toast(`今日宝箱打开啦，+${result.xp} XP！`, 'success');
  };

  const readQuote = () => {
    if (!speechSynthesisSupported()) { toast('这个浏览器没有语音朗读，换用 Chrome / Edge 试试。'); return; }
    const ok = speak(quote.en, { accent: state.profile.accent, rate: Math.min(1, state.profile.speechRate) });
    if (!ok) toast('语音朗读没有启动，再点一次试试。');
  };

  const openQuote = () => {
    actions.setLabDraft({ mode: 'en', text: quote.en });
    navigate('/lab');
  };

  const quickLinks = [
    { title: '拆句台', sub: '中译英 · 逐块精讲', icon: Languages, tone: 'lime', path: '/lab', mark: 'Aa' },
    { title: '对戏间', sub: '听示范 · 实时跟读', icon: AudioLines, tone: 'coral', path: '/voice', mark: '♪' },
    { title: '社团特训', sub: `${totalLessons} 节课 · ${exercises.length} 道题`, icon: GraduationCap, tone: 'sky', path: '/courses', mark: 'A+' },
    { title: '课间游戏', sub: '台词拼图 · 听力快问', icon: Gamepad2, tone: 'violet', path: '/play/reorder', mark: 'XP' },
  ];

  return (
    <div className="home-page page-enter">
      <header className="home-header">
        <Logo compact />
        <div className="home-tools">
          <span className="streak-chip" title="连续排练天数"><Flame size={16} fill="currentColor" /> {state.streak > 0 ? `${state.streak} 天` : '未点火'}</span>
          <a className="avatar-btn avatar-player" href="#/me" aria-label="打开我的主页"><PlayerAvatar look={state.profile.playerLook} size={39} srcOverride={state.profile.customPortraits.playerAvatar} /></a>
        </div>
      </header>

      <section className="home-greeting">
        <p className="eyebrow"><span className="live-dot" /> 旧教学楼 304 · English Club</p>
        <h1>{greeting()}，{firstName}<span className="title-dot">。</span></h1>
        <p>{state.streak > 0 ? `连续第 ${state.streak} 天来排练。今天的故事，正等你翻开。` : '今天也来 304 坐坐？故事和伙伴都在等你。'}</p>
      </section>

      {heroChapter && target ? (
        <article className={`story-hero tone-${heroChapter.color}`}>
          <div className="story-hero-art"><SceneBackdrop scene={heroChapter.scene} /></div>
          <div className="story-hero-shade" aria-hidden="true" />
          <div className="story-hero-sprite"><CharacterSprite who={heroLead} expression={target.allDone || target.mode === 'resume' ? 'smile' : 'neutral'} srcOverride={state.profile.customPortraits[heroLead]} /></div>
          <div className="story-hero-content">
            <div className="hero-kicker"><span>{target.mode === 'resume' ? '上次读到这里' : target.allDone ? '第一季 · 已读完' : '现在的主线'}</span><strong>{heroChapter.label}</strong></div>
            <h2>{heroChapter.title}</h2>
            <p className="hero-sub">{heroChapter.subtitle}</p>
            {heroRoute ? <span className="hero-route">{heroRoute.label} · 默契 {state.story.bonds[heroRoute.character]}</span> : null}
            <button className="btn btn-lime hero-cta" onClick={() => navigate(`/story/${heroChapter.id}`)}>
              {target.mode === 'resume' ? '继续故事' : target.mode === 'new' ? (heroChapter.order === 0 ? '开始序章' : '进入本话') : '重温终章'} <ArrowRight size={18} />
            </button>
          </div>
          <span className="hero-number" aria-hidden="true">{String(heroChapter.order + 1).padStart(2, '0')}</span>
          <div className="hero-progress" aria-label={`第一季已读 ${completed} / ${orderedChapters.length} 话`}><span>{completed}/{orderedChapters.length} 已读</span><i><b style={{ width: `${Math.round((completed / Math.max(1, orderedChapters.length)) * 100)}%` }} /></i></div>
        </article>
      ) : null}

      <section className="home-tavern-banner">
        <div className="home-tavern-glow" aria-hidden="true" />
        <div className="home-tavern-copy">
          <p className="eyebrow"><GlassWater size={13} /> THE PERIOD TAVERN · 句点酒馆</p>
          <h2>今晚，想和谁说说话？</h2>
          <p>把喜欢的角色请进酒馆，用英语聊两句。TA 会认真回你，还会顺手把表达改得更自然。</p>
          <button type="button" className="home-tavern-cta" onClick={() => navigate('/tavern')}>推门进酒馆 <ArrowRight size={15} /></button>
        </div>
        <div className="home-tavern-faces" aria-hidden="true">
          {(['zhixia', 'yuan', 'suyao'] as const).map((id) => <span key={id} className={`home-tavern-face tone-${id === 'zhixia' ? 'coral' : id === 'yuan' ? 'sky' : 'violet'}`}>{state.profile.characterNames[id].slice(0, 1)}</span>)}
          <span className="home-tavern-plus">＋</span>
        </div>
      </section>

      <section className="daily-card">
        <div className="daily-head">
          <div><p className="eyebrow"><Sparkles size={13} /> 今日排练清单</p><h2>把三件小事，变成习惯。</h2></div>
          <ProgressRing value={(doneCount / 3) * 100} size={46} stroke={6} color="#16211b" track="#e8e2d2"><span className="ring-frac">{doneCount}/3</span></ProgressRing>
        </div>
        <div className="daily-list">
          {quests.map((quest) => (
            <button key={quest.id} type="button" className={`quest-row ${quest.done ? 'done' : ''}`} onClick={() => navigate(QUEST_PATHS[quest.id])}>
              <span className="quest-check">{quest.done ? <Check size={15} /> : <Circle size={16} />}</span>
              <span className="quest-copy"><strong>{quest.title}</strong><small>{quest.hint}</small></span>
              <span className="quest-value">{quest.done ? '完成' : `${quest.current}/${quest.target}${quest.unit}`}</span>
              <ChevronRight size={16} className="quest-chevron" />
            </button>
          ))}
        </div>
        <button type="button" className={`chest-row ${chest.claimable ? 'can-claim' : ''} ${chest.claimed ? 'is-claimed' : ''}`} onClick={claimChest} disabled={!chest.claimable}>
          <span className="chest-icon"><Gift size={19} /></span>
          <span><strong>{chest.claimed ? '今日宝箱已开' : chest.allDone ? '清单全部完成，宝箱在发光！' : '完成清单，开今日宝箱'}</strong><small>{chest.claimed ? '明天再来，还有新的 30 XP' : '奖励 +30 XP，每日 0 点刷新'}</small></span>
          <em>{chest.claimable ? '打开' : chest.claimed ? '已领' : '待解锁'}</em>
        </button>
      </section>

      <section className="home-section">
        <div className="section-head"><div><p className="eyebrow">PLAY & LEARN</p><h2>今天练什么？</h2></div><span className="section-aside">全都免费</span></div>
        <div className="quick-grid">
          {quickLinks.map((link) => { const Icon = link.icon; return (
            <button key={link.title} type="button" className={`quick-card tone-${link.tone}`} onClick={() => navigate(link.path)}>
              <span className="quick-mark" aria-hidden="true">{link.mark}</span>
              <span className="quick-icon"><Icon size={21} /></span>
              <strong>{link.title}</strong><small>{link.sub}</small>
              <span className="quick-arrow"><ArrowRight size={16} /></span>
            </button>
          ); })}
        </div>
      </section>

      <section className="home-section">
        <div className="section-head"><div><p className="eyebrow">SEASON 01</p><h2>故事章节</h2></div><span className="section-aside">{completed}/{orderedChapters.length} 已读</span></div>
        <div className="chapter-scroller">
          {orderedChapters.map((chapter) => <ChapterCard key={chapter.id} chapter={chapter} state={state} onOpen={openChapter} />)}
        </div>
      </section>

      <section className="quote-card">
        <span className="quote-tape" aria-hidden="true" />
        <div className="quote-head"><span className="eyebrow"><BookOpenText size={13} /> 今日一句 · {quote.tag}</span><button className="icon-btn quote-sound" onClick={readQuote} aria-label="朗读今日一句"><Volume2 size={18} /></button></div>
        <p className="quote-en">“{quote.en}”</p>
        <p className="quote-zh">{quote.zh}</p>
        <button className="text-link quote-link" onClick={openQuote}>拆开这句看看 <ArrowRight size={15} /></button>
      </section>

      <footer className="home-foot"><span>句点物语 · 第一季</span><span>免费 · 开源 · 无广告</span></footer>
    </div>
  );
}