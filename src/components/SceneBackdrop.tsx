import type { SceneId } from '../types';

/**
 * 场景背景：AI 辅助生成的原创氛围插画（无人物、无文字），
 * 置于 public/scenes，随 PWA 预缓存。视觉方向参考近年青春向视觉小说的
 * 逆光、空气感与低饱和校舍氛围；不使用任何既有作品的角色或画面。
 */
const SCENE_FILE: Record<SceneId, string> = {
  gate: 'gate.jpg',
  clubroom: 'clubroom.jpg',
  classroom: 'classroom.jpg',
  rooftop: 'rooftop.jpg',
  library: 'library.jpg',
  studio: 'studio.jpg',
  stage: 'stage.jpg',
  night: 'night.jpg',
};

export function SceneBackdrop({ scene }: { scene: SceneId }) {
  const base = import.meta.env.BASE_URL || './';
  return (
    <img
      className={`scene-backdrop scene-${scene}`}
      src={`${base}scenes/${SCENE_FILE[scene] ?? 'classroom.jpg'}`}
      alt=""
      draggable={false}
      decoding="async"
      loading="eager"
      onError={(event) => { event.currentTarget.style.opacity = '0'; }}
    />
  );
}
