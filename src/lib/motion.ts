const RIPPLE_SELECTOR = 'button:not(:disabled), .nav-item, .chapter-card';

function prefersReducedMotion(): boolean {
  try { return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

/** 给按钮与底部导航加一层轻量水波纹：画在独立的 fixed 浮层里，不改按钮自身 DOM / 布局，避免快速连点时的滚动抢跑。 */
export function installTapFeedback(): void {
  if (typeof document === 'undefined') return;
  const flag = window as unknown as { __judianTapFeedback?: boolean };
  if (flag.__judianTapFeedback) return;
  flag.__judianTapFeedback = true;
  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (prefersReducedMotion()) return;
    const target = (event.target as Element | null)?.closest?.(RIPPLE_SELECTOR) as HTMLElement | null;
    if (!target || target.hasAttribute('disabled') || target.getAttribute('aria-disabled') === 'true' || target.dataset.ripple === 'off') return;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    let radius = '14px';
    try { radius = getComputedStyle(target).borderRadius || radius; } catch { /* ignore */ }
    const layer = document.createElement('span');
    layer.className = 'tap-ripple-layer'; layer.setAttribute('aria-hidden', 'true');
    layer.style.left = `${rect.left}px`; layer.style.top = `${rect.top}px`;
    layer.style.width = `${rect.width}px`; layer.style.height = `${rect.height}px`;
    layer.style.borderRadius = radius;
    const darkSurface = target.matches('.btn-primary, .btn-ink, .btn-lime, .tavern-send-btn, .tavern-mode-tab.active, .portrait-upload-btn, .nav-item.active, .theme-mini-cta, .studio-shuffle-btn, .look-chip.active, .voice-role-tab.active');
    if (darkSurface) layer.classList.add('is-light-ripple');
    const size = Math.max(rect.width, rect.height) * 1.6;
    const x = Math.min(rect.width, Math.max(0, event.clientX - rect.left));
    const y = Math.min(rect.height, Math.max(0, event.clientY - rect.top));
    const ripple = document.createElement('span');
    ripple.className = 'tap-ripple';
    ripple.style.width = `${size}px`; ripple.style.height = `${size}px`;
    ripple.style.left = `${x - size / 2}px`; ripple.style.top = `${y - size / 2}px`;
    layer.appendChild(ripple);
    document.body.appendChild(layer);
    let cleaned = false;
    const cleanup = () => { if (cleaned) return; cleaned = true; layer.remove(); };
    ripple.addEventListener('animationend', cleanup, { once: true });
    window.setTimeout(cleanup, 680);
  }, { passive: true });
}

/** 切题 / 下一步时立刻回到顶部；避免 CSS 平滑滚动和用户下一次点击抢跑。 */
export function scrollToTopNow(): void {
  try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior }); } catch { try { window.scrollTo(0, 0); } catch { /* ignore */ } }
}
