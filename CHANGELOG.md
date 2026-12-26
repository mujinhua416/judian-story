# 版本记录

## v1.0.1 · 2026-12-26

- 新增「支持句点物语」入口：设置页、档案页、README 与 `docs/SUPPORT.md`，统一指向爱发电（https://afdian.com/a/mujinhua416）。
- 新增 `.github/FUNDING.yml`（GitHub Sponsor 按钮 custom 链接到爱发电）与 `package.json` funding 字段。
- 补充 `docs/SUPPORT.md`：赞助用途、透明承诺、未成年人提示与「赞助不解锁功能、不改 MIT」。
- 修复档案页「关于句点物语」遗留的 v0.1.0 版本号，统一为 v1.0.1。
- 新增 3:4 / 16:9 宣传封面（`docs/screenshots/15-promo-cover-3x4.png` / `16-promo-cover-16x9.png`）。
- 版本：Web / Android `1.0.1`，Android versionCode `10001`，SW 缓存 `judian-story-shell-v9`。

## v1.0.0 · 正式版（2026-12-26）

**主题与界面**

- 主题工坊：4 个预设主题（暮色书页 / 樱花信笺 / 海盐汽水 / 紫藤晚风）+ 自定义主题（背景色 / 文字色 / 强调色）。
- 实时生效、自动保存（`judian.theme.v1`）；实时文字对比度提示、自动调整文字色、过暗背景自动调亮（仅开放浅色背景以保证全站可读）。
- 底部导航重做为悬浮简约 dock：6 项、圆角滑动指示块、轻量图标/文字过渡；当前标签再点平滑回顶。
- 点击反馈：轻微按压缩放 + 独立浮层水波纹；页面切换与主题切换统一缓动；支持 `prefers-reduced-motion`。
- 引导页固定默认纸页配色，不受已保存主题影响。

**修复**

- 快速连续「提交答案 → 下一题」时，答题页平滑滚动会与下一次点击抢跑，偶尔点不中按钮；答题/游戏切题改为立即回顶。
- 旧版水波纹会临时代理修改按钮 DOM，可能触发滚动跳动/点击丢失；改为画在固定浮层中，不改按钮结构。
- 修复主题卡片「默认」角标与选中勾重叠。
- 延续并文档化：Windows `aapt2` 会把嵌套资源路径写成反斜杠，Android `AssetManager` 找不到资源导致整页 404；打包脚本现在自动调用 `scripts/fix-apk-asset-paths.py` 规范化。
- 缓存防护：Android 壳停用旧 Service Worker 并清理缓存，启动 URL 带 `?appv=`，`index.html` 用 `no-store`；Web PWA 缓存升到 `judian-story-shell-v8`。

**版本**

- Web / Android 统一为 `1.0.0`，Android versionCode `10000`，APK：`release/judian-story-v1.0.0.apk`。
- 测试：10 个单元/数据测试文件、50 项测试通过；`tsc --noEmit` 通过；全部现有 QA + 新增 `qa-theme-motion.mjs` 通过。

## v0.3.0（2026-12-26）

- 句点酒馆：AI 夜谈（OpenAI 兼容 `/chat/completions`）+ 预置桌边闲话（6 话题 / 18 轮 / 36 回复）；添加/编辑/删除自定义角色卡（头像、性格、开场白、难度、借用声线）；表达小贴士与英文建议；酒馆聊天 XP/默契奖励。
- 声线工坊：适配 IndexTTS2 `/api/v1/tts` 与 RVC-Server `/models/{name}` `/params` `/convert`；角色参考音频存 IndexedDB；调试台；故事/对戏间/酒馆角色朗读接入与自动回退内置 TTS。
- 人物工坊：主角与三位伙伴都可以上传/更换自定义立绘（自动压缩、裁圆形头像）。
- Android：WebView 文件选择器、基于本地 HTTP 资源的离线页面、修复 Windows aapt2 反斜杠资源路径 404。

## v0.2.1 / v2.1 美术版

- 用 AI 半写实立绘替换手写 SVG；8 张场景；人物名字自定义；完整故事 / 课程 / 题库 / 拆句 / 口语 / 游戏 / 档案；Android 原生 TTS 与语音识别桥；离线 PWA。
