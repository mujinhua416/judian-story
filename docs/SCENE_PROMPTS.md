# 场景背景生成记录

`public/scenes/` 下的 8 张场景背景由 FLUX（通过 Pollinations 免费接口）根据以下原创提示词生成，用作 2.0 的原创氛围插画。

- 模型：`flux`，尺寸 512×1024，`nologo=true`
- 生成日期：2026-12-26
- 处理后：裁掉底部 44px 水印 → 512×980；`classroom` 与 `studio` 另做轻微提亮/对比增强；JPEG 质量 85
- 这些提示词不包含人物、既有作品名或受版权保护的角色设定
- 正式发行或商用前请复核生成服务条款，或替换为自有/委托插画；替换同名文件即可，无需改代码

| 场景 | seed | 提示词 |
| --- | --- | --- |
| `clubroom` 社团室 | 101 | Anime visual novel background art, old high school English clubroom at golden hour, tall window on the left with sheer curtains and warm sunset light, wooden desks, stacked books, cork bulletin board with paper notes, potted plant, empty room, no people, no letters, painterly detailed illustration, soft dust motes, warm amber and muted teal palette, cinematic vertical composition |
| `classroom` 教室 | 202 | Anime visual novel background art, empty Japanese high school classroom at late afternoon, rows of wooden desks and chairs, large windows with sunset light and long shadows, green chalkboard, curtains swaying, no people, no text, painterly detailed illustration, warm amber and cream palette, cinematic vertical composition |
| `gate` 校门 | 303 | Anime visual novel background art, school front gate and school building at sunset, stone wall, leafy trees, paved path, dramatic warm orange and rose clouds, glowing sun, no people, no text, painterly detailed illustration, soft light, cinematic vertical composition |
| `rooftop` 天台 | 404 | Anime visual novel background art, school rooftop at golden sunset, chain link fence, small water tank, concrete floor, vast sky with pink orange and violet clouds, distant town below, no people, no text, painterly detailed illustration, cinematic vertical composition |
| `library` 图书馆 | 505 | Anime visual novel background art, quiet school library late afternoon, tall curved wooden bookshelves full of books, warm desk lamps, large arched window with golden light, dust particles in sunbeams, reading table, no people, no legible text, painterly detailed illustration, amber and dusty lavender palette, cinematic vertical composition |
| `studio` 广播室 | 606 | Anime visual novel background art, cozy high school radio broadcasting studio at dusk, large microphone, audio mixing console, studio headphones on desk, acoustic foam walls, red ON AIR lamp glow, window showing twilight blue sky, no people, no legible text, painterly detailed illustration, teal and coral palette, cinematic vertical composition |
| `stage` 舞台 | 707 | Anime visual novel background art, school auditorium stage at night, deep crimson velvet curtains, warm golden spotlights cutting through haze, microphone stand at center, wooden floor reflecting light, empty seats in shadow, no people, no text, painterly detailed illustration, cinematic vertical composition |
| `night` 夜空 | 808 | Anime visual novel background art, school rooftop at night under a huge starry sky, bright full moon, thin clouds, distant town lights, railing in silhouette, gentle blue moonlight, no people, no text, painterly detailed illustration, deep indigo teal and warm gold palette, cinematic vertical composition |

注：`classroom.jpg` 最终采用了首次试生成（seed 41，同一主题提示词）的构图，其提示词为：“anime visual novel background art, empty high school English clubroom at golden hour, warm sunlight through tall windows, dusty bookshelves, wooden desks, notice board, sheer curtains, painterly soft lighting, cinematic, no people, detailed illustration, portrait composition”。后续生成的 `classroom` 版本未被采用。

场景在 `src/components/SceneBackdrop.tsx` 中按 `SceneId` 映射；`public/sw.js` 的 `SCENES` 列表会随应用壳一起预缓存，以支持离线阅读。
