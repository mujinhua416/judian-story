import type { BondCharacterId, ProgressState, RouteId, StoryChapter, StoryNode, StoryRoute } from '../types';
import { storyChapters, storyRoutes } from '../data/story';

export const orderedChapters: StoryChapter[] = [...storyChapters].sort((a, b) => a.order - b.order);

export function getChapterById(id: string | undefined): StoryChapter | undefined {
  return orderedChapters.find((chapter) => chapter.id === id);
}

export function getRouteInfo(route: RouteId | null | undefined): StoryRoute | undefined {
  return route ? storyRoutes.find((item) => item.id === route) : undefined;
}

export function getRouteByCharacter(character: BondCharacterId): StoryRoute | undefined {
  return storyRoutes.find((item) => item.character === character);
}

export function resolveChapterStart(chapter: StoryChapter, route: RouteId | null | undefined): string | undefined {
  if (typeof chapter.start === 'string') return chapter.start;
  if (route && chapter.start[route]) return chapter.start[route];
  return chapter.start.default;
}

export function getChapterNode(chapter: StoryChapter, nodeId: string): StoryNode | undefined {
  return chapter.nodes.find((node) => node.id === nodeId);
}

export function isChapterUnlocked(state: ProgressState, chapter: StoryChapter): boolean {
  const index = orderedChapters.findIndex((item) => item.id === chapter.id);
  if (index <= 0) return true;
  const previous = orderedChapters[index - 1];
  return state.story.completedChapters.includes(previous.id);
}

export type StoryStatus = 'done' | 'in-progress' | 'available' | 'locked';

export function getChapterStatus(state: ProgressState, chapter: StoryChapter): StoryStatus {
  if (!isChapterUnlocked(state, chapter)) return 'locked';
  if (state.story.completedChapters.includes(chapter.id)) return 'done';
  if (state.story.lastChapterId === chapter.id && state.story.lastNodeId) return 'in-progress';
  return 'available';
}

export interface StoryTarget {
  chapter: StoryChapter;
  nodeId: string;
  mode: 'resume' | 'new' | 'replay';
  allDone: boolean;
}

/** 首页「继续故事」要打开的位置：优先续读，其次下一话，全部读完则重温终章。 */
export function getHomeStoryTarget(state: ProgressState): StoryTarget | null {
  if (orderedChapters.length === 0) return null;
  const resumeChapter = getChapterById(state.story.lastChapterId ?? undefined);
  if (resumeChapter && state.story.lastNodeId && getChapterNode(resumeChapter, state.story.lastNodeId)) {
    return { chapter: resumeChapter, nodeId: state.story.lastNodeId, mode: 'resume', allDone: orderedChapters.every((chapter) => state.story.completedChapters.includes(chapter.id)) };
  }
  const next = orderedChapters.find((chapter) => !state.story.completedChapters.includes(chapter.id));
  if (next) {
    const nodeId = resolveChapterStart(next, state.story.route);
    if (nodeId) return { chapter: next, nodeId, mode: 'new', allDone: false };
  }
  const last = orderedChapters[orderedChapters.length - 1];
  const nodeId = resolveChapterStart(last, state.story.route) ?? last.nodes[0]?.id;
  if (!nodeId) return null;
  return { chapter: last, nodeId, mode: 'replay', allDone: true };
}

export function chapterLead(state: ProgressState, chapter: StoryChapter): BondCharacterId {
  if (chapter.order >= 2) {
    const route = getRouteInfo(state.story.route);
    if (route) return route.character;
  }
  return 'zhixia';
}

export function unlockedChapters(state: ProgressState): StoryChapter[] {
  return orderedChapters.filter((chapter) => isChapterUnlocked(state, chapter));
}

export function nextChapterAfter(chapterId: string): StoryChapter | undefined {
  const index = orderedChapters.findIndex((chapter) => chapter.id === chapterId);
  return index >= 0 ? orderedChapters[index + 1] : undefined;
}
