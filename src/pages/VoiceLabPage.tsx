import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, AudioLines, Info, Play, Save, Sparkles, Trash2, Upload, Volume2 } from 'lucide-react';
import { useToast } from '../components/Toast';
import { navigate } from '../lib/router';
import {
  VOICE_ROLES, defaultVoiceLabConfig, deleteVoiceReference, loadVoiceLabConfig, normalizeVoiceLabConfig,
  saveVoiceLabConfig, saveVoiceReference, synthesizeVoiceLab, type F0Method, type VoiceLabConfig, type VoiceRole,
} from '../lib/voiceLab';

const SAMPLE_TEXT = 'I was just walking by. It looked interesting, so I came in.';

export function VoiceLabPage() {
  const toast = useToast();
  const [config, setConfig] = useState<VoiceLabConfig>(() => loadVoiceLabConfig());
  const [activeRole, setActiveRole] = useState<VoiceRole>('zhixia');
  const [refBusy, setRefBusy] = useState(false);
  const [testText, setTestText] = useState(SAMPLE_TEXT);
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const runRef = useRef(0);
  const audioUrlRef = useRef<string | null>(null);

  const roleConfig = config.roles[activeRole];
  const roleName = activeRole === 'player' ? '我的声线' : VOICE_ROLES.find((item) => item.id === activeRole)?.name ?? activeRole;

  const releaseAudio = () => {
    if (audioUrlRef.current) { try { URL.revokeObjectURL(audioUrlRef.current); } catch { /* ignore */ } audioUrlRef.current = null; }
    setAudioUrl(null);
  };

  useEffect(() => () => {
    runRef.current += 1;
    abortRef.current?.abort();
    if (audioUrlRef.current) { try { URL.revokeObjectURL(audioUrlRef.current); } catch { /* ignore */ } }
  }, []);

  const save = () => {
    const normalized = normalizeVoiceLabConfig(config);
    saveVoiceLabConfig(normalized);
    setConfig(normalized);
    toast(normalized.enabled ? '声线配置已保存，角色朗读会优先使用自定义声线。' : '配置已保存；「启用自定义声线」还没有打开。', 'success');
  };

  const saveRolePatch = (patch: Partial<VoiceLabConfig['roles'][VoiceRole]>) => {
    setConfig((current) => ({ ...current, roles: { ...current.roles, [activeRole]: { ...current.roles[activeRole], ...patch } } }));
  };

  const handleRefUpload = async (file?: File) => {
    if (!file || refBusy) return;
    const role = activeRole;
    setRefBusy(true);
    try {
      const saved = await saveVoiceReference(role, file);
      setConfig((current) => ({ ...current, roles: { ...current.roles, [role]: { ...current.roles[role], refName: saved.name } } }));
      toast('参考音频已存到本机 IndexedDB，记得点「保存配置」。', 'success');
    } catch (uploadError) {
      toast(uploadError instanceof Error ? uploadError.message : '参考音频保存失败。');
    } finally {
      setRefBusy(false);
    }
  };

  const clearReference = async () => {
    const role = activeRole;
    await deleteVoiceReference(role);
    setConfig((current) => ({ ...current, roles: { ...current.roles, [role]: { ...current.roles[role], refName: '' } } }));
    toast('已移除这个角色的参考音频。');
  };

  const runTest = async () => {
    if (running) return;
    const text = testText.trim();
    if (!text) { setError('先写一句想试听的英文台词。'); return; }
    releaseAudio();
    setError(null);
    setLogs([]);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const run = ++runRef.current;
    setRunning(true);
    try {
      const url = await synthesizeVoiceLab({
        role: activeRole, text, config, signal: controller.signal,
        onLog: (line) => { if (run === runRef.current) setLogs((current) => [...current, line]); },
      });
      if (run !== runRef.current) { URL.revokeObjectURL(url); return; }
      audioUrlRef.current = url;
      setAudioUrl(url);
      setLogs((current) => [...current, '✓ 试听地址已就绪']);
    } catch (testError) {
      if (controller.signal.aborted) return;
      const message = testError instanceof Error ? testError.message : '合成失败，检查服务日志。';
      setError(message);
      setLogs((current) => [...current, `✗ ${message}`]);
    } finally {
      if (run === runRef.current) setRunning(false);
    }
  };

  const resetAddresses = () => {
    const defaults = defaultVoiceLabConfig();
    setConfig((current) => ({ ...current, indexTtsUrl: defaults.indexTtsUrl, rvcUrl: defaults.rvcUrl, f0Method: defaults.f0Method, pitch: defaults.pitch, indexRate: defaults.indexRate, protect: defaults.protect }));
    toast('已把地址与参数恢复为本地默认值，别忘保存。');
  };

  return (
    <div className="studio-page voice-lab-page page-enter">
      <div className="lesson-topbar">
        <button className="icon-btn" onClick={() => navigate('/voice')} aria-label="返回对戏间"><ArrowLeft size={21} /></button>
        <span>声线工坊 · RVC × IndexTTS</span>
        <span className="lesson-done-pill ghost">本地调试</span>
      </div>

      <div className="studio-body page-pad">
        <header className="studio-head">
          <p className="eyebrow"><AudioLines size={13} /> VOICE LAB · 自定义音色</p>
          <h1>让你的角色，用上你的声音。</h1>
          <p>把 IndexTTS 的参考音频和 RVC 模型，绑到每一个角色身上。这里可以逐个试听，确认对了再启用；配错了也不怕，合成失败会自动回退内置朗读。</p>
        </header>

        <section className="studio-card voice-lab-enable-card">
          <label className="voice-lab-switch-row">
            <input type="checkbox" checked={config.enabled} onChange={(event) => setConfig((current) => ({ ...current, enabled: event.target.checked }))} />
            <span className="voice-lab-switch-copy"><strong>启用自定义声线</strong><small>打开后：故事角色朗读、对戏间示范、酒馆语音都会优先使用 RVC × IndexTTS；失败时自动回退内置 TTS。</small></span>
          </label>
          <p className="studio-hint">不启用也可以先在这里调通链路、试听效果。配置只保存在本机浏览器；参考音频存在本机 IndexedDB，发送给你填写的 IndexTTS 服务。不建议把公共 API Key 写进共享设备。</p>
        </section>

        <section className="studio-card">
          <div className="studio-card-head"><span className="settings-icon tone-sky"><Volume2 size={19} /></span><div><h2>服务地址</h2><p>默认对应本机端口；在 Android 真机上调试电脑的服务，先看下方提示。</p></div></div>
          <div className="voice-field-grid">
            <label className="voice-field"><span>IndexTTS 服务地址</span><input value={config.indexTtsUrl} onChange={(event) => setConfig((current) => ({ ...current, indexTtsUrl: event.target.value }))} placeholder="http://127.0.0.1:8000" autoComplete="off" spellCheck={false} /></label>
            <label className="voice-field"><span>RVC 服务地址（可留空，只跑 IndexTTS）</span><input value={config.rvcUrl} onChange={(event) => setConfig((current) => ({ ...current, rvcUrl: event.target.value }))} placeholder="http://127.0.0.1:5050" autoComplete="off" spellCheck={false} /></label>
            <label className="voice-field"><span>API Key（可选，会作为 Bearer Token 发送）</span><input type="password" value={config.apiKey} onChange={(event) => setConfig((current) => ({ ...current, apiKey: event.target.value }))} placeholder="无鉴权就留空" autoComplete="off" /></label>
          </div>
          <div className="voice-param-row">
            <label className="voice-param"><span>音高 f0up_key <em>{config.pitch >= 0 ? `+${config.pitch}` : config.pitch}</em></span><input type="range" min="-12" max="12" step="1" value={config.pitch} onChange={(event) => setConfig((current) => ({ ...current, pitch: Number(event.target.value) }))} /></label>
            <label className="voice-param"><span>检索率 index_rate <em>{config.indexRate.toFixed(2)}</em></span><input type="range" min="0" max="1" step="0.05" value={config.indexRate} onChange={(event) => setConfig((current) => ({ ...current, indexRate: Number(event.target.value) }))} /></label>
            <label className="voice-param"><span>保护 protect <em>{config.protect.toFixed(2)}</em></span><input type="range" min="0" max="1" step="0.05" value={config.protect} onChange={(event) => setConfig((current) => ({ ...current, protect: Number(event.target.value) }))} /></label>
            <label className="voice-field voice-field-inline"><span>f0 方法</span><select value={config.f0Method} onChange={(event) => setConfig((current) => ({ ...current, f0Method: event.target.value as F0Method }))}><option value="harvest">harvest</option><option value="rmvpe">rmvpe</option><option value="crepe">crepe</option><option value="pm">pm</option></select></label>
          </div>
          <p className="studio-hint">接口适配：IndexTTS2 API（<code>POST /api/v1/tts</code>，multipart：<code>spk_audio</code> + <code>text</code>，返回 WAV）；RVC-Server / rvc-python（<code>POST /models/{'{name}'}</code> → <code>/params</code> → <code>/convert</code>，JSON 里传 <code>audio_data</code> base64）。服务需要允许跨域（CORS）。</p>
        </section>

        <section className="studio-card">
          <div className="studio-card-head"><span className="settings-icon tone-coral"><Sparkles size={19} /></span><div><h2>角色声线</h2><p>每个角色一份 IndexTTS 参考音频，再按需绑定 RVC 模型；不绑 RVC 就只用 IndexTTS 原声。</p></div></div>
          <div className="voice-role-tabs">
            {VOICE_ROLES.map((role) => (
              <button type="button" key={role.id} className={`voice-role-tab ${activeRole === role.id ? 'active' : ''}`} onClick={() => setActiveRole(role.id)} aria-pressed={activeRole === role.id}>
                <strong>{role.name}</strong><small>{role.hint}</small>
                {config.roles[role.id].refName ? <i className="voice-role-dot" aria-label="已上传参考音频" /> : null}
              </button>
            ))}
          </div>

          <div className="voice-role-editor">
            <div className="voice-role-editor-title"><span>正在编辑</span><strong>{roleName}</strong></div>
            <label className="voice-field"><span>RVC 模型名（留空则不做 RVC 转换）</span><input value={roleConfig.rvcModel} onChange={(event) => saveRolePatch({ rvcModel: event.target.value })} placeholder="例如 zhixia_v2；可在 RVC /models 列表里查看" autoComplete="off" spellCheck={false} /></label>
            <div className="voice-ref-row">
              <div className="voice-ref-copy"><strong>{roleConfig.refName ? `参考音频：${roleConfig.refName}` : '还没有参考音频'}</strong><small>5–15 秒干净人声，WAV / MP3 / M4A 都可以；它决定 IndexTTS 的「原声」音色。</small></div>
              <label className={`portrait-upload-btn ${refBusy ? 'is-busy' : ''}`}><Upload size={13} /> {refBusy ? '读取中…' : (roleConfig.refName ? '更换音频' : '上传参考音频')}<input className="voice-ref-file" data-ref-role={activeRole} type="file" accept="audio/*" onChange={(event) => { const picked = event.target.files?.[0]; event.target.value = ''; void handleRefUpload(picked); }} /></label>
              {roleConfig.refName ? <button type="button" className="portrait-clear-btn" onClick={() => void clearReference()}><Trash2 size={12} /> 移除</button> : null}
            </div>
          </div>
        </section>

        <section className="studio-card">
          <div className="studio-card-head"><span className="settings-icon tone-violet"><Play size={19} /></span><div><h2>调试台</h2><p>用当前角色（{roleName}）与当前配置试一句。会按「IndexTTS → RVC → 播放」依次执行并显示每一步。</p></div></div>
          <label className="voice-field"><span>试听台词</span><textarea className="voice-test-text" rows={2} value={testText} onChange={(event) => setTestText(event.target.value)} maxLength={220} /></label>
          <div className="voice-test-actions">
            <button type="button" className="btn btn-primary" onClick={() => void runTest()} disabled={running}><Play size={16} /> {running ? '合成中…' : '合成并试听'}</button>
            <button type="button" className="btn btn-ghost" onClick={resetAddresses}>恢复默认地址</button>
          </div>
          {logs.length > 0 ? <ol className="voice-lab-log">{logs.map((line, index) => <li key={`${index}-${line}`} className={line.startsWith('✗') ? 'bad' : line.startsWith('✓') ? 'good' : ''}>{line}</li>)}</ol> : null}
          {error ? <div className="voice-lab-error"><Info size={15} /><span>{error}</span></div> : null}
          {audioUrl ? <div className="voice-lab-player"><audio key={audioUrl} controls autoPlay src={audioUrl} /><small>如果没自动播放，点一下播放器；这是你当前角色、当前配置生成的试听音频。</small></div> : null}
          <p className="studio-hint">本页不会上传音色到句点的服务器；请求会直接发往你填写的服务。Android 真机要连电脑上的 IndexTTS / RVC：先在电脑执行 <code>adb reverse tcp:8000 tcp:8000</code> 与 <code>adb reverse tcp:5050 tcp:5050</code>，或把地址换成电脑的局域网 IP；并确认服务开放 CORS。</p>
        </section>

        <div className="studio-savebar">
          <button type="button" className="btn btn-primary btn-wide btn-lg" onClick={save}><Save size={19} /> 保存配置</button>
          <p>{config.enabled ? '自定义声线已启用：角色朗读会优先走 RVC × IndexTTS。' : '自定义声线未启用：角色朗读仍使用内置 TTS；调试台仍可试听。'}</p>
        </div>
      </div>
    </div>
  );
}