# 角色立绘生成记录

`public/characters/` 中的 3 张伙伴立绘与 4 套主角立绘由 FLUX（经 Pollinations 免费接口）根据以下本项目原创提示词生成；随后用本地 Python 脚本抠图、裁切并转成 WebP。

- 模型：`flux`，请求尺寸 768×1024（返回约 665×886），`nologo=true`
- 生成日期：2026-12-26
- 这些提示词不包含既有作品的角色、画师名或版权设定；所有形象为原创
- 正式发行或商用前请复核生成服务条款，或替换为自有/委托插画。替换同名文件即可

## 三位伙伴

| 文件名 | seed | 提示词 |
| --- | --- | --- |
| `zhixia.webp` 林知夏 | 1121 | refined anime visual novel character sprite, original high school girl, long dark auburn hair with side-swept bangs, teal eyes, gentle confident smile, coral ribbon bow, gold star hairpin, dark teal school blazer, white blouse, coral ribbon tie, upper body portrait, standing, facing viewer, isolated on pure white background, clean cel shaded illustration, soft warm rim light, detailed eyes, no text, no watermark, no other people |
| `yuan.webp` 周予安 | 2242 | 2D anime visual novel character art, hand-drawn cel shaded illustration, original high school boy with tousled chestnut brown hair, warm amber eyes, cheerful confident grin, mustard yellow casual jacket over white t-shirt, black headphones resting around neck, upper body, facing viewer, standing, soft muted sage green background, clean lineart, luminous detailed eyes, soft rim light, no text, no watermark, no other people |
| `suyao.webp` 苏遥 | 3353 | soft painterly anime visual novel portrait, original high school girl, long dark violet hair with a loose side braid, round thin gold glasses, calm lavender-grey eyes, gentle shy smile, pale lilac cardigan over white blouse, sage ribbon bow, holding a dark green poetry book against her chest, upper body, facing viewer, soft warm cream background, detailed eyes, soft rim light, no text, no watermark, no other people |

## 四套主角立绘（人物工坊）

| 文件名 | seed | 界面标签 | 提示词 |
| --- | --- | --- | --- |
| `player-short.webp` | 4401 | 栗棕微卷 | soft painterly anime visual novel portrait, original high school student, short tousled chestnut hair, warm brown eyes, easygoing gentle smile, cream hoodie over white t-shirt, small silver necklace, upper body, facing viewer, soft warm neutral background, detailed eyes, soft rim light, no text, no watermark, no other people |
| `player-bob.webp` | 4402 | 黑发波波 | soft painterly anime visual novel portrait, original high school student, shoulder-length dark brown bob hair, hazel eyes, calm gentle smile, mustard knit cardigan over white blouse, soft warm neutral background, upper body, facing viewer, detailed eyes, soft rim light, no text, no watermark, no other people |
| `player-ponytail.webp` | 4403 | 利落马尾 | soft painterly anime visual novel portrait, original high school student, high ponytail dark brown hair, olive green eyes, confident warm smile, sage green track jacket over white t-shirt, soft warm neutral background, upper body, facing viewer, detailed eyes, soft rim light, no text, no watermark, no other people |
| `player-buns.webp` | 4404 | 半扎丸子 | soft painterly anime visual novel portrait, original high school student, double buns warm auburn hair, amber eyes, bright gentle smile, lilac knit vest over white shirt, small gold star hairpin, soft warm neutral background, upper body, facing viewer, detailed eyes, soft rim light, no text, no watermark, no other people |

说明：生成结果与提示词并不完全逐项对应——`short` 实际是棕色微卷中长发，`buns` 实际是半扎丸子头；界面标签按最终成图命名。四套主角均为原创学生形象，玩家可自行选择更认同的一张。

## 裁切与抠图流程

- 原始 JPG 约 665×886，右下角带服务水印；先裁掉底部 44–50px 的水印区域。`yuan` 另有约 20px 的白色生成边框，先裁去四周 20px。
- 三位伙伴：从四边泛洪填充背景（按与背景中位色的 RGB 距离；`zhixia` φ=42、`yuan` φ=36；`suyao` 背景为渐变灰，改用 HSV/暖度判据：`R−G < 14`、`G−B < 24` 等，避免误删紫发与粉毛衣），再对 alpha 做 3px 收缩与 0.8px 高斯羽化；自动裁掉透明边缘并统一到 840px 高。
- 主角四套：保留完整的柔和背景（在人物工坊里作为圆角卡片展示）；同时从原图截取 1:1 头像裁切（512×512），分别保存 `player-*-avatar.webp`；头像裁切框：short `(70,0,590,520)`、bob `(90,0,550,460)`、ponytail `(30,40,510,520)`、buns `(100,30,640,570)`。
- 输出：透明伙伴立绘 `zhixia/yuan/suyao.webp`；主角全图 `player-{short,bob,ponytail,buns}.webp`；主角头像 `player-*-avatar.webp`。全部走 `public/characters/`，并由 `public/sw.js` 的 `PORTRAITS` 列表随 PWA 预缓存。

## 为什么不继续用 SVG 画脸

2.0 曾用纯手写 SVG 重绘日系半身像（渐变眼睛、8 种表情），虽然比例比 Q 版成熟，但用户反馈「看着很瘆人」。复盘原因：大而对称的眼睛、过度光滑的皮肤、僵硬的笑和矢量轮廓叠在一起，容易触发恐怖谷效应，且很难用规则实现参考图那种柔和、真实的五官过渡。2.1 改为 AI 辅助的半写实插画，并把脸部交给成图而不是规则拼装；体验明显更自然。

代价是每位角色只有一张柔和的中性神情，不再逐句切换 8 种表情。情绪由剧本、选项反馈、语气标点与界面微动效承担。这是当前版本明确的设计取舍。
