# 贡献指南

欢迎一起把「句点物语」继续做下去。不需要先成为英语老师或前端专家——你可以只贡献一道好题、一张表达卡，或者一段对话。

## 开始之前

```bash
pnpm install
pnpm dev
pnpm test
pnpm typecheck
```

请先开 issue 或在 draft PR 里说明方向；涉及角色性格、主线走向的大改动先讨论一下，避免和现有设定冲突。

## 最需要的贡献

- **更多章节**：给 `src/data/story.ts` 写新的路线 / 故事（请先用 `src/data/validation.test.ts` 的约束自测：节点 id 唯一、引用存在、无环、路线可独立到达、选项含 `effect.note` 与 `responseEn`）
- **更多课程与题**：`src/data/courses.ts`、`src/data/exercises.ts`。每道题请写：中文解析（为什么对、为什么错）、hint、可接受译法、知识点；不要声称来自高考真题
- **离线引擎规则**：在 `src/lib/analyzer.ts` 增补真实出现过的句型 + 对应的测试样例；规则宁可保守，不要给出误导性的语法判断
- **更多跟读脚本 / 听力 / 拼图**：`src/data/playContent.ts`
- **可访问性、性能、英语表达纠错、翻译校对**：都欢迎

## 内容风格

- 面向中国高中生，简体中文；全年龄、尊重、不刻板、不油腻
- 解释具体、准确、少说空话；语用建议要说明「为什么这样说更得体」
- 所有内容原创或明确标注来源与许可；提交即表示你同意以 MIT License 发布
- 不得加入付费墙、广告、隐藏收费或把学习数据上传到自有服务器

## 提交前自检

```bash
pnpm test
pnpm typecheck
pnpm build
```

如果改了剧本或题库，请确认 `src/data/validation.test.ts` 通过；如果改了界面，最好用手机视口（390×844）看一遍，并检查 `scripts/qa-*.mjs` 相关用例。
