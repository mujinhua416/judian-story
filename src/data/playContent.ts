import type { ListeningQuestion, ReorderPuzzle, Accent, BondCharacterId } from '../types';

export interface VoiceScript {
  id: string; en: string; zh: string; title: string; scenario: string; tag: string; tip: string; character?: BondCharacterId;
}

export const voiceScripts: VoiceScript[] = [
  {
    "id": "try",
    "title": "先开口，再完美",
    "scenario": "初遇 · 勇气",
    "tag": "日常口语",
    "en": "I'd love to give it a try.",
    "zh": "我很想试一试。",
    "tip": "I'd = I would；would love to do sth. 比 want to 更委婉、更有期待感；give it a try 试一试。",
    "character": "zhixia"
  },
  {
    "id": "rain",
    "title": "雨天的决定",
    "scenario": "语法 · 让步与不定式",
    "tag": "长句节奏",
    "en": "Although it was raining, we still decided to go to the park.",
    "zh": "虽然下雨了，我们仍然决定去公园。",
    "tip": "读的时候在逗号后停半拍；although 和 but 不能同时用，still 可以保留。",
    "character": "zhixia"
  },
  {
    "id": "dreams",
    "title": "把梦想说成真",
    "scenario": "语法 · only 倒装",
    "tag": "演讲力",
    "en": "Only by studying hard can you make your dreams come true.",
    "zh": "只有努力学习，你才能实现梦想。",
    "tip": "can 要重读并稍微停顿：Only by studying hard / CAN you make...。",
    "character": "yuan"
  },
  {
    "id": "confident",
    "title": "练出来的自信",
    "scenario": "成长 · 越……越……",
    "tag": "每日一句",
    "en": "The more you practice, the more confident you will become.",
    "zh": "你练得越多，就会越自信。",
    "tip": "the more 之间的停顿要清楚；confident 重音在第一音节 /ˈkɒnfɪdənt/。"
  },
  {
    "id": "breath",
    "title": "予安的底气",
    "scenario": "广播站 · 虚拟语气",
    "tag": "情绪表达",
    "en": "If I were you, I would take a deep breath and start again.",
    "zh": "如果我是你，我会深呼吸，然后重新开始。",
    "tip": "If I were you 中常用 were；take a deep breath 深呼吸，注意 breath /breθ/ 的尾音。",
    "character": "yuan"
  },
  {
    "id": "loudest",
    "title": "安静的人，响亮的故事",
    "scenario": "图书馆 · 最高级",
    "tag": "温柔表达",
    "en": "The quietest people often have the loudest stories.",
    "zh": "最安静的人，往往有最精彩的故事。",
    "tip": "quietest /ˈkwaɪətɪst/ 有三个音节，慢慢读清楚；loudest 重读。",
    "character": "suyao"
  },
  {
    "id": "brave",
    "title": "勇敢比完美重要",
    "scenario": "English Night · 成长",
    "tag": "舞台口语",
    "en": "It's not about being perfect; it's about being brave enough to speak.",
    "zh": "重要的不是完美，而是有勇气开口。",
    "tip": "not about being... about being... 两个 being 都要读轻；brave enough 注意连读。"
  },
  {
    "id": "onair",
    "title": "校园广播开场",
    "scenario": "广播站 · 开场白",
    "tag": "真实场景",
    "en": "May I have your attention, please? This is your English Club speaking.",
    "zh": "请大家注意。这里是英语社的广播。",
    "tip": "May I have your attention, please? 是广播和演讲的万能开场；speaking 表示“这里是……在说话”。",
    "character": "yuan"
  },
  {
    "id": "show",
    "title": "The show must go on",
    "scenario": "戏剧社 · 舞台信念",
    "tag": "舞台口语",
    "en": "The show must go on, even if the stage lights fail.",
    "zh": "即使舞台灯坏了，演出也要继续。",
    "tip": "go on 继续；even if 即使。两个意群之间稍作停顿。",
    "character": "zhixia"
  }
];

export const reorderPuzzles: ReorderPuzzle[] = [
  {
    "id": "re-try",
    "tokens": [
      "I",
      "would",
      "love",
      "to",
      "give",
      "it",
      "a",
      "try."
    ],
    "hint": "我很想试一试。",
    "explanation": "would love to do sth. 表示“很想做某事”，比 want to 更委婉；give it a try 是固定搭配“试一试”，it 放在 give 和 a try 中间。",
    "level": 1
  },
  {
    "id": "re-although",
    "tokens": [
      "Although",
      "it",
      "was",
      "raining,",
      "we",
      "still",
      "decided",
      "to",
      "go",
      "out."
    ],
    "hint": "虽然下雨了，我们还是决定出去。",
    "explanation": "although 引导让步状语从句，不能与 but 连用；主句可以用 still。decide to do sth. 决定做某事。",
    "level": 1
  },
  {
    "id": "re-reading",
    "tokens": [
      "Reading",
      "not only",
      "broadens",
      "our",
      "horizons,",
      "but also",
      "allows",
      "us",
      "to relax."
    ],
    "hint": "阅读不仅能开阔我们的视野，还能让我们放松。",
    "explanation": "Reading 是动名词作主语，谓语用单数 broadens；not only...but also... 连接两个并列谓语；allow sb. to do sth. 允许某人做某事。",
    "level": 2
  },
  {
    "id": "re-only",
    "tokens": [
      "Only",
      "by",
      "studying",
      "hard",
      "can",
      "you",
      "make",
      "your",
      "dreams",
      "come",
      "true."
    ],
    "hint": "只有努力学习，你才能实现梦想。",
    "explanation": "Only + 方式状语置于句首，主句部分倒装：can you make...；make sth. come true 使某事成真。",
    "level": 2
  },
  {
    "id": "re-book",
    "tokens": [
      "The",
      "book",
      "I",
      "bought",
      "yesterday",
      "is",
      "really",
      "interesting."
    ],
    "hint": "我昨天买的那本书真的很有趣。",
    "explanation": "I bought yesterday 是修饰 the book 的定语从句，省略了关系代词 that / which；主语中心词是 book，所以谓语用 is。",
    "level": 2
  },
  {
    "id": "re-were",
    "tokens": [
      "If",
      "I",
      "were",
      "you,",
      "I",
      "would",
      "apologize",
      "to",
      "her."
    ],
    "hint": "如果我是你，我会向她道歉。",
    "explanation": "与现在事实相反的虚拟语气：if 从句用 were，主句用 would + 动词原形；apologize to sb. 向某人道歉。",
    "level": 2
  },
  {
    "id": "re-more",
    "tokens": [
      "The",
      "more",
      "you",
      "practice,",
      "the",
      "more",
      "confident",
      "you",
      "will",
      "become."
    ],
    "hint": "你练得越多，就会越自信。",
    "explanation": "the + 比较级, the + 比较级：越……，越……。前一个分句用一般现在时，后一个分句用一般将来时。",
    "level": 1
  },
  {
    "id": "re-until",
    "tokens": [
      "Not",
      "until",
      "he",
      "sat",
      "down",
      "did",
      "he",
      "realize",
      "how",
      "tired",
      "he",
      "was."
    ],
    "hint": "直到坐下，他才意识到自己有多累。",
    "explanation": "Not until + 时间状语（从句）置于句首时，主句用部分倒装：did he realize...；how tired he was 是宾语从句，用陈述语序。",
    "level": 3
  }
];

export const listeningQuestions: ListeningQuestion[] = [
  {
    "id": "li-more",
    "sentence": "The more you practice, the more confident you will become.",
    "question": "这句话是什么意思？",
    "options": [
      "你练习得越多，就会越自信。",
      "你练习得越少，就越没有压力。",
      "只有自信的人才能多练习。",
      "练习会让时间过得更快。"
    ],
    "answer": "你练习得越多，就会越自信。",
    "explanation": "“the + 比较级, the + 比较级”表示“越……，越……”。practice 和 confident 要听清。"
  },
  {
    "id": "li-until",
    "sentence": "Not until he sat down did he realize how tired he was.",
    "question": "说话人想表达什么？",
    "options": [
      "他一坐下就睡着了。",
      "他直到坐下才意识到自己有多累。",
      "他意识到自己应该站起来。",
      "他坐下之前就知道自己累了。"
    ],
    "answer": "他直到坐下才意识到自己有多累。",
    "explanation": "Not until... 置于句首，主句部分倒装 did he realize。关键词：sat down、realize、how tired。"
  },
  {
    "id": "li-show",
    "sentence": "The show must go on, even if the stage lights fail.",
    "question": "这句话表达了什么态度？",
    "options": [
      "舞台灯一坏，演出就取消。",
      "即使舞台灯坏了，演出也要继续。",
      "演出前一定要检查舞台灯光。",
      "今天的演出可以推迟。"
    ],
    "answer": "即使舞台灯坏了，演出也要继续。",
    "explanation": "go on 继续；even if 即使，引导让步状语从句。must 重读，表达坚定的态度。"
  },
  {
    "id": "li-rather",
    "sentence": "I'd rather stay in and read than go out tonight.",
    "question": "说话人今晚更想做什么？",
    "options": [
      "出去参加聚会。",
      "待在家里看书。",
      "去书店买书。",
      "早点上床睡觉。"
    ],
    "answer": "待在家里看书。",
    "explanation": "would rather do A than do B 表示“宁愿做 A 而不愿做 B”。stay in 待在家里，read 看书。"
  },
  {
    "id": "li-had",
    "sentence": "Had I known you were coming, I would have saved you a seat.",
    "question": "说话人为什么没有给你留座位？",
    "options": [
      "因为不知道你要来。",
      "因为座位不够。",
      "因为来得太晚了。",
      "因为忘记订座位了。"
    ],
    "answer": "因为不知道你要来。",
    "explanation": "Had I known... = If I had known...，是与过去事实相反的虚拟语气倒装；主句用 would have done。"
  },
  {
    "id": "li-quiet",
    "sentence": "The quietest people often have the loudest stories.",
    "question": "这句话想说什么？",
    "options": [
      "安静的人通常没有故事。",
      "最安静的人往往有最精彩的故事。",
      "声音最大的人故事最多。",
      "写故事的时候需要保持安静。"
    ],
    "answer": "最安静的人往往有最精彩的故事。",
    "explanation": "quietest 和 loudest 构成对比；最高级前用 the。loudest stories 指“最精彩、最打动人的故事”。"
  },
  {
    "id": "li-club",
    "sentence": "Excuse me, could you tell me where the English Club is?",
    "question": "说话人想做什么？",
    "options": [
      "询问英语社在哪里。",
      "邀请对方加入英语社。",
      "询问英语社几点关门。",
      "抱怨找不到老师。"
    ],
    "answer": "询问英语社在哪里。",
    "explanation": "where the English Club is 是宾语从句，用陈述语序，不能说 where is the English Club。"
  },
  {
    "id": "li-busy",
    "sentence": "No matter how busy you are, you should make time to read.",
    "question": "这句话在建议什么？",
    "options": [
      "忙的时候就不要读书。",
      "不管多忙，都要抽时间阅读。",
      "读得越多，就会越忙。",
      "只有闲下来才能读书。"
    ],
    "answer": "不管多忙，都要抽时间阅读。",
    "explanation": "No matter how + 形容词 + 主语 + 谓语，表示“无论多么……”。make time to do sth. 抽时间做某事。"
  }
];

export const VOICE_ACCENTS: { id: Accent; label: string; short: string }[] = [
  { id: 'en-US', label: '美式发音', short: 'US' },
  { id: 'en-GB', label: '英式发音', short: 'UK' },
];
