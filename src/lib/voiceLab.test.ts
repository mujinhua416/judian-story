import { describe, expect, it } from 'vitest';
import { defaultVoiceLabConfig, indexTtsEndpoint, isRoleVoiceReady, normalizeVoiceLabConfig, rvcBaseUrl } from './voiceLab';

describe('voice lab config', () => {
  it('normalizes numeric ranges, method and role fields', () => {
    const config = normalizeVoiceLabConfig({ enabled: true, indexTtsUrl: ' http://127.0.0.1:8000/ ', rvcUrl: ' http://127.0.0.1:5050/// ', pitch: 99, indexRate: -2, protect: 2, f0Method: 'bad' as never, roles: { zhixia: { refName: 'x.wav', rvcModel: ' zz_v2 ' } } });
    expect(config.enabled).toBe(true);
    expect(config.indexTtsUrl).toBe('http://127.0.0.1:8000/');
    expect(config.rvcUrl).toBe('http://127.0.0.1:5050///');
    expect(config.pitch).toBe(24); expect(config.indexRate).toBe(0); expect(config.protect).toBe(1);
    expect(config.f0Method).toBe('harvest');
    expect(config.roles.zhixia).toEqual({ refName: 'x.wav', rvcModel: 'zz_v2' });
    expect(config.roles.yuan).toEqual({ refName: '', rvcModel: '' });
  });

  it('builds endpoint URLs and only takes over roles that are fully ready', () => {
    expect(indexTtsEndpoint('http://127.0.0.1:8000')).toBe('http://127.0.0.1:8000/api/v1/tts');
    expect(indexTtsEndpoint('http://127.0.0.1:8000/api/v1/tts/')).toBe('http://127.0.0.1:8000/api/v1/tts');
    expect(rvcBaseUrl('http://127.0.0.1:5050///')).toBe('http://127.0.0.1:5050');
    const config = defaultVoiceLabConfig();
    expect(isRoleVoiceReady(config, 'zhixia')).toBe(false);
    config.enabled = true; config.roles.zhixia.refName = 'ref.wav';
    expect(isRoleVoiceReady(config, 'zhixia')).toBe(true);
    expect(isRoleVoiceReady(config, 'yuan')).toBe(false);
  });
});
