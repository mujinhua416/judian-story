import { useMemo, useState } from 'react';
import { SUPPORT_URL } from '../data/support';
import { BookOpen, Bookmark, ChevronDown, ChevronRight, Flame, Heart, Mic, Settings, Sparkles, Star, Target, Trash2, Trophy, Volume2 } from 'lucide-react';
import { useProgress } from '../lib/useProgress';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import { getCharacterShortName } from '../lib/identity';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { getAchievements, getLevelInfo, countCorrectAnswers } from '../lib/progression';
import { lastNDates, weekdayShort } from '../lib/date';
import { getRouteInfo, orderedChapters } from '../lib/storyEngine';
import { speak, speechSynthesisSupported } from '../lib/speech';
import type { BondCharacterId } from '../types';

const ACHIEVEMENT_ICONS = { sparkles: Sparkles, book: BookOpen, mic: Mic, flame: Flame, target: Target, trophy: Trophy, heart: Heart, star: Star };
const BONDS: BondCharacterId[] = ['zhixia', 'yuan', 'suyao'];

export function ProfilePage() {
  const { state, actions } = useProgress();
  const toast = useToast();
  const [showAllBookmarks, setShowAllBookmarks] = useState(false);
  const [showAllVocab, setShowAllVocab] = useState(false);
  const level = getLevelInfo(state.xp);
  const achievements = getAchievements(state);
  const earned = achievements.filter((item) => item.earned).length;
  const correctSolved = countCorrectAnswers(state);
  const route = getRouteInfo(state.story.route);
  const week = useMemo(() => {
    const days = lastNDates(7);
    const values = days.map((day) => state.history.find((item) => item.date === day)?.xp ?? 0);
    const max = Math.max(10, ...values);
    return days.map((day, index) => ({ day, xp: values[index], percent: Math.max(4, Math.round((values[index] / max) * 100)) }));
  }, [state.history]);
  const weekTotal = week.reduce((sum, item) => sum + item.xp, 0);
  const bookmarksShown = showAllBookmarks ? state.bookmarks : state.bookmarks.slice(0, 3);
  const vocabShown = showAllVocab ? state.vocab : state.vocab.slice(0, 8);

  const readAloud = (text: string) => {
    if (!speechSynthesisSupported()) { toast('这个浏览器没有语音朗读，换用 Chrome / Edge 试试。'); return; }
    const ok = speak(text, { accent: state.profile.accent, rate: Math.max(0.75, state.profile.speechRate) });
    if (!ok) toast('语音朗读没有启动，再点一次试试。');
  };

  const goesToLab = (en: string) => { actions.setLabDraft({ mode: 'en', text: en }); navigate('/lab'); };
  const goesToVoice = (en: string) => { actions.setVoiceDraft({ en }); navigate('/voice'); };

  return (
    <div className="profile-page page-pad page-enter">
      <header className="profile-topbar"><p className="eyebrow">MY CLUB FILE · 社团档案</p><a href="#/settings" className="icon-btn" aria-label="打开设置"><Settings size={20} /></a></header>
      <section className="profile-hero">
        <div className="profile-avatar is-player"><PlayerAvatar look={state.profile.playerLook} size={80} srcOverride={state.profile.customPortraits.playerAvatar} /><span className="profile-level-badge">Lv.{level.level}</span></div>
        <div className="profile-hero-copy"><h1>{state.profile.name}<span className="title-dot">。</span></h1><p>{level.title} · 英语社 {route ? route.label : '新成员'}</p><div className="level-bar"><span style={{ width: `${level.percent}%` }} /></div><small>{level.next === null ? '已达最高等级，了不起！' : `距离 Lv.${level.level + 1} 还差 ${level.next - state.xp} XP`}</small></div>
      </section>

      <section className="profile-stats">
        <div><span className="stat-icon tone-coral"><Flame size={18} /></span><strong>{state.streak}<small> 天</small></strong><p>连续排练</p></div>
        <div><span className="stat-icon tone-lime"><Sparkles size={18} /></span><strong>{state.xp}<small> XP</small></strong><p>累计经验</p></div>
        <div><span className="stat-icon tone-sky"><Target size={18} /></span><strong>{correctSolved}<small> 题</small></strong><p>已掌握</p></div>
        <div><span className="stat-icon tone-violet"><Mic size={18} /></span><strong>{state.voiceSessions}<small> 次</small></strong><p>勇敢开口</p></div>
      </section>

      <a className="profile-studio-entry" href="#/studio">
        <PlayerAvatar look={state.profile.playerLook} size={44} className="studio-entry-avatar" srcOverride={state.profile.customPortraits.playerAvatar} />
        <span className="studio-entry-copy"><strong>人物工坊</strong><small>换发型和配饰，给主角与三位伙伴改名字</small></span>
        <ChevronRight size={18} />
      </a>

      <section className="profile-card bonds-card">
        <div className="section-head"><div><p className="eyebrow">AFTER SCHOOL</p><h2>放课后的羁绊</h2></div><span className="section-aside">{state.story.completedChapters.length}/{orderedChapters.length} 话已读</span></div>
        <div className="bond-list">
          {BONDS.map((id) => {
            const value = state.story.bonds[id]; const isRoute = route?.character === id; const displayName = getCharacterShortName(state.profile.characterNames, id);
            return (
              <div key={id} className={`bond-row ${isRoute ? 'is-route' : ''}`}>
                <span className={`bond-avatar bond-${id}`}>{displayName.slice(0, 1)}</span>
                <div className="bond-copy"><div><strong>{displayName}</strong>{isRoute ? <em>当前路线</em> : null}<span>{value} / 20</span></div><div className="bond-bar"><i style={{ width: `${Math.min(100, (value / 20) * 100)}%` }} /></div></div>
              </div>
            );
          })}
        </div>
        <div className="bond-foot"><span><Heart size={15} fill="currentColor" /> 结局收集 {state.story.endingsSeen.length}/3</span><span>默契来自每一次认真回应</span></div>
      </section>

      <section className="profile-card week-card">
        <div className="section-head"><div><p className="eyebrow">THIS WEEK</p><h2>本周排练记录</h2></div><span className="section-aside">{weekTotal} XP</span></div>
        <div className="week-chart" role="img" aria-label="近七天经验值柱状图">
          {week.map((item, index) => (
            <div key={item.day} className={`week-col ${index === week.length - 1 ? 'today' : ''}`}><span className="week-xp">{item.xp > 0 ? item.xp : ''}</span><div className="week-bar-wrap"><i style={{ height: `${item.percent}%` }} /></div><small>{weekdayShort(item.day)}</small></div>
          ))}
        </div>
      </section>

      <section className="profile-card">
        <div className="section-head"><div><p className="eyebrow">ACHIEVEMENTS</p><h2>成就徽章</h2></div><span className="section-aside">{earned}/{achievements.length} 已获得</span></div>
        <div className="achievement-grid">
          {achievements.map((item) => { const Icon = ACHIEVEMENT_ICONS[item.icon]; return (
            <div key={item.id} className={`achievement ${item.earned ? 'earned' : 'locked'}`} title={`${item.description}（${item.current}/${item.target}）`}>
              <span className="achievement-icon"><Icon size={21} /></span><div><strong>{item.title}</strong><p>{item.earned ? item.description : `${item.current}/${item.target} · ${item.description}`}</p></div>{item.earned ? <span className="achievement-check">✓</span> : null}
            </div>
          ); })}
        </div>
      </section>

      <section className="profile-card saved-card">
        <div className="section-head"><div><p className="eyebrow">MY COLLECTION</p><h2>收藏句子</h2></div><span className="section-aside">{state.bookmarks.length} 句</span></div>
        {state.bookmarks.length === 0 ? <p className="empty-line">还没有收藏句子。在拆句台遇到喜欢的，就把它留下。</p> : (
          <div className="saved-list">
            {bookmarksShown.map((sentence) => (
              <div className="saved-sentence" key={sentence}><button type="button" className="icon-btn saved-sound" onClick={() => readAloud(sentence)} aria-label="朗读收藏句子"><Volume2 size={16} /></button><p>{sentence}</p><div className="saved-actions"><button type="button" onClick={() => goesToVoice(sentence)}>跟读</button><button type="button" onClick={() => goesToLab(sentence)}>再拆</button></div></div>
            ))}
            {state.bookmarks.length > 3 ? <button type="button" className="text-link saved-more" onClick={() => setShowAllBookmarks((value) => !value)}>{showAllBookmarks ? '收起' : `展开全部 ${state.bookmarks.length} 句`} <ChevronDown size={15} className={showAllBookmarks ? 'flip' : ''} /></button> : null}
          </div>
        )}
      </section>

      <section className="profile-card saved-card">
        <div className="section-head"><div><p className="eyebrow">VOCABULARY</p><h2>我的生词本</h2></div><span className="section-aside">{state.vocab.length} 词</span></div>
        {state.vocab.length === 0 ? <p className="empty-line">还没有生词。拆句时点开单词卡，就能把不熟的词收进这里。</p> : (
          <div className="vocab-grid">
            {vocabShown.map((item) => (
              <div className="vocab-chip" key={item.word}><button type="button" onClick={() => readAloud(item.word)} aria-label={`朗读 ${item.word}`}><Volume2 size={15} /></button><div><strong>{item.word}</strong><span>{item.zh}</span></div><button type="button" className="vocab-remove" onClick={() => actions.removeVocab(item.word)} aria-label={`从生词本移除 ${item.word}`}><Trash2 size={14} /></button></div>
            ))}
            {state.vocab.length > 8 ? <button type="button" className="text-link saved-more" onClick={() => setShowAllVocab((value) => !value)}>{showAllVocab ? '收起' : `展开全部 ${state.vocab.length} 词`} <ChevronDown size={15} className={showAllVocab ? 'flip' : ''} /></button> : null}
          </div>
        )}
      </section>

      <section className="profile-links">
        <a href="#/settings" className="profile-link"><span><Settings size={18} /><strong>偏好设置</strong><small>每日目标、发音、重置进度</small></span><ChevronRight size={18} /></a>
        <a href="#/settings" className="profile-link"><span><Bookmark size={18} /><strong>关于句点物语</strong><small>免费开源 · 数据只在本机 · v1.0.1</small></span><ChevronRight size={18} /></a>
        <a href={SUPPORT_URL} className="profile-link support-profile-link"><span><Heart size={18} /><strong>支持句点物语</strong><small>喜欢它？去爱发电请作者喝杯无酒精特调 · 不解锁功能</small></span><ChevronRight size={18} /></a>
      </section>
      <p className="fineprint center">把英语，玩成你的拿手好戏。</p>
    </div>
  );
}