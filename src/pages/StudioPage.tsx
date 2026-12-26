import { useState } from 'react';
import { ArrowLeft, Check, Heart, Image as ImageIcon, RotateCcw, Save, Shuffle, Sparkles, Upload, UserRound } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { PlayerAvatar, PlayerSprite } from '../components/PlayerAvatar';
import { CharacterSprite } from '../components/CharacterSprite';
import { useProgress } from '../lib/useProgress';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import { processPortraitFile } from '../lib/portraitUpload';
import {
  DEFAULT_CHARACTER_NAMES, DEFAULT_PLAYER_LOOK, HAIR_STYLE_OPTIONS, getCharacterShortName,
  sanitizeCharacterNames, sanitizeCustomPortraits, sanitizePlayerLook,
} from '../lib/identity';
import type { BondCharacterId, CharacterNames, CustomPortraits, HairStyle } from '../types';

const PARTNERS: BondCharacterId[] = ['zhixia', 'yuan', 'suyao'];
const PARTNER_ROLES: Record<BondCharacterId, string> = { zhixia: '英语社社长 · 舞台组', yuan: '广播站 DJ · 广播组', suyao: '校刊编辑 · 编辑部' };
const PARTNER_NAMES: Record<BondCharacterId, string> = { zhixia: '林知夏', yuan: '周予安', suyao: '苏遥' };

const PORTRAIT_HINT: Record<HairStyle, string> = {
  short: '温柔 · 松弛感', bob: '安静 · 书卷气', ponytail: '飒爽 · 行动派', buns: '元气 · 古灵精怪',
};

type UploadSlot = 'player' | BondCharacterId;

export function StudioPage() {
  const { state, actions } = useProgress();
  const toast = useToast();
  const [name, setName] = useState(state.profile.name);
  const [characterNames, setCharacterNames] = useState<CharacterNames>({ ...state.profile.characterNames });
  const [portrait, setPortrait] = useState<HairStyle>(state.profile.playerLook.hairStyle);
  const [customPortraits, setCustomPortraits] = useState<CustomPortraits>({ ...state.profile.customPortraits });
  const [useCustomPlayer, setUseCustomPlayer] = useState(Boolean(state.profile.customPortraits.player));
  const [uploadBusy, setUploadBusy] = useState<UploadSlot | null>(null);
  const [saving, setSaving] = useState(false);

  const cleanName = name.replace(/\s+/g, ' ').trim().slice(0, 12);
  const cleanedNames = sanitizeCharacterNames(characterNames);
  const cleanedLook = sanitizePlayerLook({ ...state.profile.playerLook, hairStyle: portrait });
  const cleanedCustoms = sanitizeCustomPortraits(customPortraits);
  const hasUploadedPlayer = Boolean(cleanedCustoms.player);
  const usingCustomPlayer = useCustomPlayer && hasUploadedPlayer;
  const effectiveCustoms: CustomPortraits = { ...cleanedCustoms };
  if (!usingCustomPlayer) { delete effectiveCustoms.player; delete effectiveCustoms.playerAvatar; }
  const savedCustoms = sanitizeCustomPortraits(state.profile.customPortraits);
  const changed = cleanName !== state.profile.name
    || JSON.stringify(cleanedNames) !== JSON.stringify(state.profile.characterNames)
    || cleanedLook.hairStyle !== state.profile.playerLook.hairStyle
    || JSON.stringify(effectiveCustoms) !== JSON.stringify(savedCustoms);

  const randomizePortrait = () => {
    const pool = HAIR_STYLE_OPTIONS.filter((item) => item.id !== portrait);
    setPortrait(pool[Math.floor(Math.random() * pool.length)].id);
    setUseCustomPlayer(false);
  };

  const restoreDefaults = () => {
    setPortrait(DEFAULT_PLAYER_LOOK.hairStyle);
    setCharacterNames({ ...DEFAULT_CHARACTER_NAMES });
    setCustomPortraits({});
    setUseCustomPlayer(false);
    toast('已恢复默认立绘与伙伴名字，还没保存哦');
  };

  const handleUpload = async (slot: UploadSlot, file: File | undefined) => {
    if (!file || uploadBusy) return;
    setUploadBusy(slot);
    try {
      const processed = await processPortraitFile(file, slot === 'player');
      if (slot === 'player') {
        setCustomPortraits((current) => ({ ...current, player: processed.full, playerAvatar: processed.avatar }));
        setUseCustomPlayer(true);
        toast('已换上你上传的立绘，记得点保存！', 'success');
      } else {
        setCustomPortraits((current) => ({ ...current, [slot]: processed.full }));
        toast(`已换上${getCharacterShortName(cleanedNames, slot)}的新立绘，记得保存！`, 'success');
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : '图片处理失败，换一张试试。');
    } finally {
      setUploadBusy(null);
    }
  };

  const clearPartnerPortrait = (id: BondCharacterId) => {
    setCustomPortraits((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const save = () => {
    if (!changed || saving) return;
    setSaving(true);
    const nextName = cleanName || state.profile.name || '同学';
    actions.updateProfile({ name: nextName, characterNames: cleanedNames, playerLook: cleanedLook, customPortraits: effectiveCustoms });
    setName(nextName); setCharacterNames(cleanedNames); setCustomPortraits(effectiveCustoms); setUseCustomPlayer(Boolean(effectiveCustoms.player)); setSaving(false);
    toast('新立绘与新名字已经写进社团档案！', 'success');
    window.setTimeout(() => navigate('/me'), 320);
  };

  return (
    <div className="studio-page page-enter">
      <div className="lesson-topbar">
        <button className="icon-btn" onClick={() => navigate('/me')} aria-label="返回我的档案"><ArrowLeft size={21} /></button>
        <span>人物工坊 · 打造独一无二的你</span>
        <span className="lesson-done-pill ghost">实时预览</span>
      </div>

      <div className="studio-body page-pad">
        <header className="studio-head">
          <p className="eyebrow"><Sparkles size={13} /> CHARACTER STUDIO</p>
          <h1>把主角，换成你喜欢的样子。</h1>
          <p>从四张立绘里选一张，或上传你自己的图片；三位伙伴也可以分别换立绘、改名字。你的选择会直接写进故事里。</p>
        </header>

        <section className="studio-stage tone-yellow" aria-label="实时形象预览">
          <span className="studio-stage-tag">LIVE PREVIEW</span>
          <div className="studio-preview-copy">
            <p className="eyebrow">英语社 · 新成员</p>
            <h2>{cleanName || '你的名字'}</h2>
            <p>「这一次，换你来写自己的设定。」</p>
            <div className="studio-preview-actions">
              <button type="button" className="studio-shuffle-btn" onClick={randomizePortrait}><Shuffle size={14} /> 换一张立绘</button>
              <button type="button" className="studio-text-btn" onClick={restoreDefaults}><RotateCcw size={13} /> 恢复默认</button>
            </div>
          </div>
          <div className={`studio-preview-art ${usingCustomPlayer ? 'is-custom' : ''}`}><PlayerSprite look={cleanedLook} srcOverride={usingCustomPlayer ? cleanedCustoms.player : null} /></div>
          <span className="studio-preview-no" aria-hidden="true">304</span>
        </section>

        <section className="studio-card">
          <div className="studio-card-head"><span className="settings-icon tone-lime"><UserRound size={19} /></span><div><h2>我的名字</h2><p>故事里的伙伴会这样称呼你，最多 12 个字。</p></div></div>
          <input className="studio-name-input" value={name} maxLength={12} onChange={(event) => setName(event.target.value)} placeholder="你的名字" aria-label="主角名字" autoComplete="off" />
        </section>

        <section className="studio-card">
          <div className="studio-card-head"><span className="settings-icon tone-coral"><ImageIcon size={19} /></span><div><h2>我的立绘</h2><p>四套内置立绘，或者上传你自己的图片——透明底 PNG 的效果最好。</p></div></div>
          <div className="portrait-grid">
            {HAIR_STYLE_OPTIONS.map((item) => (
              <button type="button" key={item.id} className={`portrait-option ${!usingCustomPlayer && portrait === item.id ? 'active' : ''}`} onClick={() => { setPortrait(item.id); setUseCustomPlayer(false); }} aria-pressed={!usingCustomPlayer && portrait === item.id}>
                <PlayerAvatar look={{ ...cleanedLook, hairStyle: item.id }} size={62} />
                <strong>{item.label}</strong>
                <small>{PORTRAIT_HINT[item.id]}</small>
                {!usingCustomPlayer && portrait === item.id ? <span className="portrait-check"><Check size={11} /></span> : null}
              </button>
            ))}
          </div>

          <div className="portrait-upload-row">
            {cleanedCustoms.player && cleanedCustoms.playerAvatar ? <PlayerAvatar look={cleanedLook} size={48} srcOverride={cleanedCustoms.playerAvatar} /> : <span className="portrait-upload-placeholder"><Upload size={18} /></span>}
            <div className="portrait-upload-copy">
              <strong>{usingCustomPlayer ? '正在使用你上传的立绘' : (hasUploadedPlayer ? '已上传自定义立绘（未启用）' : '想换成自己的图片？')}</strong>
              <small>{usingCustomPlayer ? '会自动裁切一张圆形头像。保存后会显示在首页、档案、选择支与剧情里。' : '从相册选一张人物图：透明底 PNG 最自然，带背景的插画会以圆角卡片呈现。'}</small>
            </div>
            <div className="portrait-upload-actions">
              {hasUploadedPlayer && !usingCustomPlayer ? <button type="button" className="portrait-clear-btn" onClick={() => setUseCustomPlayer(true)}>使用已上传的</button> : null}
              <label className={`portrait-upload-btn ${uploadBusy === 'player' ? 'is-busy' : ''}`}>
                <Upload size={13} /> {uploadBusy === 'player' ? '处理中…' : (hasUploadedPlayer ? '重新上传' : '上传立绘')}
                <input className="portrait-file" data-portrait-slot="player" type="file" accept="image/*" onChange={(event) => { const picked = event.target.files?.[0]; event.target.value = ''; void handleUpload('player', picked); }} />
              </label>
            </div>
          </div>
          <p className="studio-hint">建议使用竖版半身图；上传图片只保存在本机，会自动压缩并裁切头像（取图片上方居中区域）。</p>
        </section>

        <section className="studio-card partners-card">
          <div className="studio-card-head"><span className="settings-icon tone-sky"><Heart size={19} /></span><div><h2>伙伴的名字</h2><p>只改称呼，不改性格与声音。保存后，剧情、选项、小贴士和档案会一起换成新名字。</p></div></div>
          <div className="partner-name-list">
            {PARTNERS.map((id) => (
              <label key={id} className={`partner-name-row tone-${CHARACTERS[id].color}`}>
                <span className="partner-dot">{getCharacterShortName(cleanedNames, id).slice(0, 1)}</span>
                <span className="partner-name-copy"><strong>{PARTNER_ROLES[id]}</strong><span>原来的名字：{DEFAULT_CHARACTER_NAMES[id]}</span></span>
                <input value={characterNames[id]} maxLength={8} onChange={(event) => setCharacterNames((current) => ({ ...current, [id]: event.target.value }))} placeholder={DEFAULT_CHARACTER_NAMES[id]} aria-label={`${DEFAULT_CHARACTER_NAMES[id]}的新名字`} autoComplete="off" />
              </label>
            ))}
          </div>
          <p className="studio-hint">比如把「林知夏」改成「夏夏」：故事正文里的“知夏”也会一起变成“夏夏”。名字最多 8 个字；留空会恢复默认。</p>
        </section>

        <section className="studio-card partner-portraits-card">
          <div className="studio-card-head"><span className="settings-icon tone-violet"><ImageIcon size={19} /></span><div><h2>伙伴立绘</h2><p>给三位伙伴分别换上你喜欢的立绘。不改名字、不换声音，只换样子。</p></div></div>
          <div className="partner-portrait-list">
            {PARTNERS.map((id) => (
              <div className="partner-portrait-row" key={id}>
                <div className={`partner-portrait-thumb tone-${CHARACTERS[id].color}`}><CharacterSprite who={id} expression="smile" srcOverride={cleanedCustoms[id]} /></div>
                <div className="partner-portrait-copy"><strong>{getCharacterShortName(cleanedNames, id)}</strong><span>{cleanedCustoms[id] ? '已上传自定义立绘' : '内置立绘'}</span></div>
                <div className="partner-portrait-actions">
                  <label className={`portrait-upload-btn is-light ${uploadBusy === id ? 'is-busy' : ''}`}>
                    <Upload size={12} /> {uploadBusy === id ? '处理中…' : (cleanedCustoms[id] ? '更换' : '上传')}
                    <input className="portrait-file" data-portrait-slot={id} type="file" accept="image/*" onChange={(event) => { const picked = event.target.files?.[0]; event.target.value = ''; void handleUpload(id, picked); }} />
                  </label>
                  {cleanedCustoms[id] ? <button type="button" className="portrait-clear-btn" onClick={() => clearPartnerPortrait(id)}>用回内置</button> : null}
                </div>
              </div>
            ))}
          </div>
          <p className="studio-hint">透明底 PNG 竖版立绘最自然；带背景的插画会作为圆角卡片出现在剧情舞台、首页与引导页。图片只存本机，并会压缩到约 760px 以内。</p>
        </section>

        <div className="studio-savebar">
          <button type="button" className="btn btn-primary btn-wide btn-lg" onClick={save} disabled={!changed || saving}><Save size={19} /> {saving ? '正在保存…' : '保存立绘与名字'}</button>
          <p>{changed ? '保存后会立刻应用到故事、首页、对戏间和你的个人档案。' : '还没有改动。选一张立绘、上传图片，或者给伙伴改个新名字吧。'}</p>
        </div>
      </div>
    </div>
  );
}
