export interface ProcessedPortrait {
  full: string;
  avatar?: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('图片读取失败，换一张试试。'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('这张图片无法解析，请换一张 PNG / JPEG / WebP。'));
    image.src = src;
  });
}

function encodeCanvas(canvas: HTMLCanvasElement, quality: number): string {
  try {
    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) return webp;
  } catch { /* ignore */ }
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * 把用户选择的图片处理成可存进 localStorage 的立绘：
 * - 最长边约 760px，优先 WebP（透明 PNG 的 alpha 会保留）
 * - 如果仍然太大，会逐步缩小/降质量，确保 localStorage 放得下
 * - 主角额外生成一张 384×384 的圆头像（截取上方区域）
 */
export async function processPortraitFile(file: File, includeAvatar = false): Promise<ProcessedPortrait> {
  if (!file || !file.type.startsWith('image/')) throw new Error('请选择一张图片（PNG / JPEG / WebP）。');
  if (file.size > 15 * 1024 * 1024) throw new Error('图片太大了，请选择 15MB 以内的图片。');
  const source = await readFileAsDataUrl(file);
  const image = await loadImage(source);
  const w = image.naturalWidth || image.width;
  const h = image.naturalHeight || image.height;
  if (!w || !h) throw new Error('图片尺寸读取失败，换一张试试。');

  let maxSide = 760;
  let quality = 0.82;
  let canvas: HTMLCanvasElement | null = null;
  let full = '';
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const scale = Math.min(1, maxSide / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    canvas = document.createElement('canvas');
    canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('当前环境不支持图片处理。');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, cw, ch);
    full = encodeCanvas(canvas, quality);
    if (full.length <= 340_000) break;
    maxSide = Math.round(maxSide * 0.82);
    quality = Math.max(0.52, quality - 0.06);
  }
  if (!canvas || full.length > 650_000) throw new Error('这张图片压缩后仍然太大，换一张简单些的图片试试。');

  let avatar: string | undefined;
  if (includeAvatar) {
    const cw = canvas.width; const ch = canvas.height;
    const side = Math.max(1, Math.round(Math.min(cw, ch * 0.68)));
    const sx = Math.round((cw - side) / 2);
    const sy = Math.round(ch * 0.012);
    const av = document.createElement('canvas');
    av.width = 384; av.height = 384;
    const actx = av.getContext('2d');
    if (actx) {
      actx.imageSmoothingEnabled = true;
      actx.imageSmoothingQuality = 'high';
      actx.drawImage(canvas, sx, sy, side, side, 0, 0, 384, 384);
      avatar = encodeCanvas(av, 0.82);
    }
  }
  return { full, avatar };
}
