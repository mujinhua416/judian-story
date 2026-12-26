import { useSyncExternalStore } from 'react';
import { progressStore } from './progressStore';

/** 订阅本机学习进度；actions 上的方法会同步更新并写入 localStorage。 */
export function useProgress() {
  const state = useSyncExternalStore(progressStore.subscribe, progressStore.getState, progressStore.getState);
  return { state, actions: progressStore };
}
