# Third-party notices

句点物语的原创代码、故事、课程、题目与界面 SVG 图形采用 [MIT License](LICENSE)。角色半身立绘与场景背景为 AI 辅助生成的原创插画（见下）。以下第三方组件保留各自许可；具体版本请见 `pnpm-lock.yaml`。

| 组件 | 用途 | 许可 |
| --- | --- | --- |
| React / React DOM | UI 运行时 | MIT |
| Vite / @vitejs/plugin-react | 开发服务器与构建 | MIT |
| TypeScript | 类型检查 | Apache-2.0 |
| lucide-react | 图标 | ISC |
| compromise | 英文词性标注 | MIT |
| Vitest | 单元测试 | MIT |
| playwright-core | 本地端到端验收脚本 | Apache-2.0 |
| @fontsource-variable/fraunces | Fraunces 字体（可变） | 字体 SIL OFL 1.1 · 打包 MIT |
| @fontsource-variable/plus-jakarta-sans | Plus Jakarta Sans 字体（可变） | 字体 SIL OFL 1.1 · 打包 MIT |

## 外部服务

项目的默认翻译功能会向 MyMemory 的公开 API 发送中文文本（仅当你在拆句台点击翻译时）。MyMemory 是第三方服务，其使用条款与可用性不由本项目控制。可选的 AI / LibreTranslate 引擎由使用者自行配置，本项目不收取任何费用，也不代管你的 API Key。

故事、角色、课程、题目与解析均为本项目原创；题库为原创模拟题，不来自任何高考真题。
## 场景背景插画与设计参考

- `public/scenes/*.jpg`（8 张场景）与 `public/characters/*.webp`（3 位伙伴、4 套主角立绘、4 张头像）由 **FLUX**（经 Pollinations 免费推理接口）根据本项目原创提示词辅助生成；提示词不包含既有作品名称、画师名或受版权保护的角色设定。场景生成于 2026-12；角色与人物工坊提示词记录在 `docs/PORTRAIT_PROMPTS.md`。正式发行或商用前请复核该服务的输出条款，或替换为自有/委托插画。
- 角色立绘的背景抠图与头像裁切由本项目脚本完成，原始生成图与成图均不与任何既有 Galgame 素材相似或相同。
- 2.0–2.1 美术方向参考了 *ATRI -My Dear Moments-*、*Summer Pockets*、*9-nine-* 等青春向视觉小说的公开美术与评论，以及用户提供的三张氛围参考图；只参考配色、光线与版式方向，未使用其中任何角色、场景、标志、UI 或文本素材。具体来源见 [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md)。