import type { SentenceAnalysis } from '../types';

export interface CuratedSentence extends SentenceAnalysis {
  id: string;
}

const curatedInput = [
  {
    "id": "env",
    "zh": "我认为保护环境是每个人的责任。",
    "en": "I believe that protecting the environment is everyone's responsibility.",
    "structure": "主干：I believe + that 宾语从句。从句内部是「动名词短语作主语 + is + 表语」的主系表结构。",
    "chunks": [
      {
        "text": "I believe",
        "role": "主谓",
        "phonetic": "aɪ bɪˈliːv",
        "meaning": "我认为；我相信",
        "note": "I 是主语，believe 是谓语。后面接 that 引导的宾语从句，说明“相信”的内容。"
      },
      {
        "text": "that",
        "role": "引导词",
        "phonetic": "ðæt",
        "meaning": "（引导宾语从句）",
        "note": "只起连接作用，不作成分、没有词义；口语里常省略。这里不能换成 what。"
      },
      {
        "text": "protecting the environment",
        "role": "动名词",
        "phonetic": "prəˈtektɪŋ ði ɪnˈvaɪrənmənt",
        "meaning": "保护环境",
        "note": "动名词短语在从句中作主语，视为单数；protect the environment 是高频搭配。"
      },
      {
        "text": "is",
        "role": "系动词",
        "phonetic": "ɪz",
        "meaning": "是",
        "note": "从句的系动词用单数 is，与前面的动名词短语保持一致。"
      },
      {
        "text": "everyone's responsibility",
        "role": "表语",
        "phonetic": "ˈevriwʌnz rɪˌspɒnsəˈbɪləti",
        "meaning": "每个人的责任",
        "note": "everyone's 是名词所有格；responsible 是形容词，responsibility 是名词。常用 It is everyone's responsibility to do sth."
      }
    ],
    "notes": [
      {
        "title": "that 能省吗？",
        "body": "在 believe、think、say 等动词后的宾语从句里，that 常可省略，意思不变。但主语从句放在句首时，that 不能省。"
      },
      {
        "title": "动名词作主语，谓语用单数",
        "body": "protecting the environment 是一个整体，所以用 is，而不是 are。两个动名词并列作主语时才用复数。"
      },
      {
        "title": "responsibility 的家族",
        "body": "responsible adj. 负责的 → responsibility n. 责任。搭配：take responsibility for... 对……负责；It is one's responsibility to do sth. 做某事是某人的责任。"
      }
    ],
    "translateNote": "中文的“我认为”在英文里用 I believe that... 很自然；如果只是普通看法，也可以说 I think that...。",
    "source": "curated"
  },
  {
    "id": "raining",
    "zh": "虽然下雨了，我们仍然决定去公园。",
    "en": "Although it was raining, we still decided to go to the park.",
    "structure": "Although 引导让步状语从句 + 主句（we + still + decided + to go...）。",
    "chunks": [
      {
        "text": "Although",
        "role": "引导词",
        "phonetic": "ɔːlˈðəʊ",
        "meaning": "虽然；尽管",
        "note": "引导让步状语从句。although 不能和 but 在同一个句子里连用，但可以和 yet、still 搭配。"
      },
      {
        "text": "it was raining,",
        "role": "从句",
        "phonetic": "ɪt wəz ˈreɪnɪŋ",
        "meaning": "当时正在下雨",
        "note": "it 指天气；was raining 是过去进行时，表示过去某个时刻正在进行的动作。"
      },
      {
        "text": "we",
        "role": "主语",
        "phonetic": "wiː",
        "meaning": "我们",
        "note": "主句的主语。"
      },
      {
        "text": "still",
        "role": "状语",
        "phonetic": "stɪl",
        "meaning": "仍然",
        "note": "副词作状语，通常放在实义动词前、be 动词后。"
      },
      {
        "text": "decided",
        "role": "谓语",
        "phonetic": "dɪˈsaɪdɪd",
        "meaning": "决定（过去式）",
        "note": "decide 的过去式。decide to do sth. 决定做某事。"
      },
      {
        "text": "to go",
        "role": "不定式",
        "phonetic": "tə ɡəʊ",
        "meaning": "去",
        "note": "不定式作 decide 的宾语；decide 后不能直接跟动词原形。"
      },
      {
        "text": "to the park",
        "role": "介词短语",
        "phonetic": "tə ðə pɑːk",
        "meaning": "去公园",
        "note": "介词短语表示方向；park 前加定冠词 the。"
      }
    ],
    "notes": [
      {
        "title": "although 与 but 二选一",
        "body": "中文常说“虽然……但是……”，英语里 although/though 和 but 不能同时出现。想强调转折，可以保留 still 或 yet。"
      },
      {
        "title": "过去进行时：给故事一个背景",
        "body": "was raining 描述过去某个时刻正在下雨，为“仍然决定出门”做铺垫，画面感更强。"
      },
      {
        "title": "decide 的两种常用结构",
        "body": "decide to do sth. 决定做某事；decide not to do sth. 决定不做某事。名词形式是 decision：make a decision。"
      }
    ],
    "translateNote": "中文里“虽然……但是……”成对出现；英语里 although 和 but 只能二选一。本句用 still 加强转折，是正确搭配。",
    "source": "curated"
  },
  {
    "id": "book",
    "zh": "这本书是我读过的最有趣的一本。",
    "en": "This is the most interesting book I have ever read.",
    "structure": "主干：This is + 表语。表语 book 后接一个省略了关系词的定语从句 I have ever read。",
    "chunks": [
      {
        "text": "This",
        "role": "主语",
        "phonetic": "ðɪs",
        "meaning": "这；这本书",
        "note": "作主语，指代前面提到的书。"
      },
      {
        "text": "is",
        "role": "系动词",
        "phonetic": "ɪz",
        "meaning": "是",
        "note": "主系表结构的系动词。"
      },
      {
        "text": "the most interesting book",
        "role": "表语",
        "phonetic": "ðə məʊst ˈɪntrəstɪŋ bʊk",
        "meaning": "最有趣的书",
        "note": "interesting 是多音节形容词，最高级用 the most + 形容词，再修饰 book。"
      },
      {
        "text": "I have ever read",
        "role": "定语",
        "phonetic": "aɪ həv ˈevə red",
        "meaning": "我读过的最……的",
        "note": "修饰先行词 book 的定语从句，省略了作宾语的关系代词 that/which；ever 常与现在完成时连用，表示“曾经”。"
      }
    ],
    "notes": [
      {
        "title": "最高级 + 现在完成时定语从句",
        "body": "This is the most interesting book I have ever read. 这是“这是我读过的最……的……”的高频句型。read 的过去分词仍是 read，读音变为 /red/。"
      },
      {
        "title": "关系代词作宾语可省略",
        "body": "the book (that/which) I read yesterday：that/which 作 read 的宾语，可以省略；作主语时不能省，如 the book that interests me。"
      },
      {
        "title": "interesting 还是 interested？",
        "body": "interesting 修饰事物，“令人感兴趣的”；interested 修饰人，“感到有兴趣的”。I am interested in the interesting book."
      }
    ],
    "translateNote": "中文的“我读过的”放在名词前面；英文用定语从句放在 book 后面。不能写成 ...book I have ever read it，因为 read 的宾语就是 book，不能再加 it。",
    "source": "curated"
  },
  {
    "id": "dream",
    "zh": "只有努力学习，你才能实现梦想。",
    "en": "Only by studying hard can you make your dreams come true.",
    "structure": "Only + 方式状语置于句首 → 主句部分倒装 can you → make + 宾语 + 宾语补足语（come true）。",
    "chunks": [
      {
        "text": "Only by studying hard",
        "role": "状语",
        "phonetic": "ˈəʊnli baɪ ˈstʌdiɪŋ hɑːd",
        "meaning": "只有通过努力学习",
        "note": "only + 介词短语放在句首，主句要用部分倒装；by doing sth. 表示“通过做某事”。"
      },
      {
        "text": "can you",
        "role": "谓语",
        "phonetic": "kən juː",
        "meaning": "你才能；情态动词 + 主语（倒装）",
        "note": "情态动词 can 提到主语 you 前面，构成部分倒装。正常语序是 you can...。"
      },
      {
        "text": "make",
        "role": "谓语",
        "phonetic": "meɪk",
        "meaning": "使；让",
        "note": "make + 宾语 + 宾语补足语，意思是“使……”。"
      },
      {
        "text": "your dreams",
        "role": "宾语",
        "phonetic": "jɔː driːmz",
        "meaning": "你的梦想",
        "note": "dream 是可数名词，这里用复数表示多个梦想。"
      },
      {
        "text": "come true",
        "role": "补语",
        "phonetic": "kʌm truː",
        "meaning": "实现；成真",
        "note": "come true 是不及物短语，不能用于被动语态；make sth. come true 使某事成真。"
      }
    ],
    "notes": [
      {
        "title": "only 位于句首的倒装",
        "body": "only + 状语（介词短语、副词或状语从句）置于句首时，主句部分倒装：Only by studying hard can you succeed. 如果 only 修饰主语，则不用倒装：Only you can do it."
      },
      {
        "title": "make 的宾语补足语",
        "body": "make + 宾语 + 形容词 / 动词原形 / 名词：make your dreams come true；make him happy；make it a rule。这里 come true 补充说明 dreams 的结果。"
      },
      {
        "title": "come true 不用被动",
        "body": "come true 意为“实现、成真”，是不及物短语，没有被动形式。不能说 My dream was come true，应说 My dream came true."
      }
    ],
    "translateNote": "“只有……才……”常由 Only + 状语提前 + 部分倒装来表达。英语里只倒装助动词或情态动词，实义动词保持原形：can you make，而不是 can make you。",
    "source": "curated"
  },
  {
    "id": "tired",
    "zh": "他太累了，以至于一回家就睡着了。",
    "en": "He was so tired that he fell asleep as soon as he got home.",
    "structure": "主句：He was so tired；that 引导结果状语从句，从句内又包含 as soon as 引导的时间状语从句。",
    "chunks": [
      {
        "text": "He",
        "role": "主语",
        "phonetic": "hiː",
        "meaning": "他",
        "note": "主句主语。"
      },
      {
        "text": "was",
        "role": "系动词",
        "phonetic": "wəz",
        "meaning": "是（过去式）",
        "note": "主句的系动词，过去式为 was。"
      },
      {
        "text": "so tired",
        "role": "表语",
        "phonetic": "səʊ ˈtaɪəd",
        "meaning": "太累了",
        "note": "so + 形容词，与后面的 that 构成 so...that... 结构，引导结果状语从句。"
      },
      {
        "text": "that",
        "role": "引导词",
        "phonetic": "ðæt",
        "meaning": "以至于",
        "note": "引导结果状语从句，常与 so...that... 搭配。"
      },
      {
        "text": "he",
        "role": "主语",
        "phonetic": "hiː",
        "meaning": "他",
        "note": "结果状语从句的主语。"
      },
      {
        "text": "fell asleep",
        "role": "谓语",
        "phonetic": "fel əˈsliːp",
        "meaning": "睡着了",
        "note": "fall asleep 是固定搭配，fall 的过去式是 fell；asleep 是形容词，不能单独作谓语。"
      },
      {
        "text": "as soon as",
        "role": "引导词",
        "phonetic": "əz suːn əz",
        "meaning": "一……就……",
        "note": "引导时间状语从句。两个动作紧接着发生，常用一般过去时。"
      },
      {
        "text": "he got home",
        "role": "从句",
        "phonetic": "hiː ɡɒt həʊm",
        "meaning": "他到家",
        "note": "get home 中 home 是副词，前面不加 to；got 是 get 的过去式。"
      }
    ],
    "notes": [
      {
        "title": "so...that... 与 such...that...",
        "body": "so + 形容词/副词 + that...；such + (a/an) + 形容词 + 名词 + that...。例如：It was such a tiring day that...。"
      },
      {
        "title": "fall asleep ≠ feel sleepy",
        "body": "fall asleep 强调“入睡”的动作；feel sleepy 表示“感到困倦”。He fell asleep. 他睡着了。He felt sleepy. 他感到困了。"
      },
      {
        "title": "home 是副词",
        "body": "get home / go home / come home 中都不加 to；但 get to school、arrive at the station 要加介词。"
      }
    ],
    "translateNote": "“太……以至于……”用 so + adj./adv. + that...；如果后面接的是名词，则改用 such + (a/an) + adj. + n. + that...。",
    "source": "curated"
  },
  {
    "id": "wonder",
    "zh": "我想知道你是否能帮我学英语。",
    "en": "I wonder if you could help me learn English.",
    "structure": "主干：I wonder + if 宾语从句。从句是 you could help me learn English，用陈述语序。",
    "chunks": [
      {
        "text": "I",
        "role": "主语",
        "phonetic": "aɪ",
        "meaning": "我",
        "note": "主句主语。"
      },
      {
        "text": "wonder",
        "role": "谓语",
        "phonetic": "ˈwʌndə",
        "meaning": "想知道",
        "note": "wonder 后可接 if/whether 引导的宾语从句，也可接 wh- 疑问词。"
      },
      {
        "text": "if",
        "role": "引导词",
        "phonetic": "ɪf",
        "meaning": "是否",
        "note": "在动词后引导宾语从句，相当于 whether。介词后或句首主语从句中只能用 whether。"
      },
      {
        "text": "you",
        "role": "主语",
        "phonetic": "juː",
        "meaning": "你",
        "note": "从句的主语。"
      },
      {
        "text": "could help",
        "role": "谓语",
        "phonetic": "kəd help",
        "meaning": "能帮助",
        "note": "could 在这里比 can 更委婉；help sb. (to) do sth. 帮助某人做某事。"
      },
      {
        "text": "me",
        "role": "宾语",
        "phonetic": "miː",
        "meaning": "我",
        "note": "人称代词宾格，作 help 的宾语；不能写成 I。"
      },
      {
        "text": "learn English",
        "role": "补语",
        "phonetic": "lɜːn ˈɪŋɡlɪʃ",
        "meaning": "学英语",
        "note": "作 help 的宾语补足语，前面省略了 to：help me (to) learn English。"
      }
    ],
    "notes": [
      {
        "title": "宾语从句用陈述语序",
        "body": "I wonder if you could help me. 不能说 I wonder if could you help me. 疑问词引导宾语从句时同样用陈述语序：I wonder where he is."
      },
      {
        "title": "could 更委婉",
        "body": "Could you help me...? 比 Can you help me...? 听起来更客气、更委婉，不是过去时。"
      },
      {
        "title": "help 的搭配",
        "body": "help sb. (to) do sth. 帮助某人做某事；help sb. with sth. 在某方面帮助某人。两者可以互换：help me learn English = help me with my English."
      }
    ],
    "translateNote": "“我想知道你是否……”英文用 I wonder if/whether you...；“帮我学英语”用 help me learn English，help 后面用动词原形或 to do。",
    "source": "curated"
  },
  {
    "id": "reading",
    "zh": "阅读不仅能开阔我们的视野，还能让我们放松。",
    "en": "Reading not only broadens our horizons, but also allows us to relax.",
    "structure": "主干：Reading + not only broadens... + but also allows...。两个谓语由 not only...but also... 并列连接。",
    "chunks": [
      {
        "text": "Reading",
        "role": "动名词",
        "phonetic": "ˈriːdɪŋ",
        "meaning": "阅读",
        "note": "动名词作主语，视为单数，所以谓语用 broadens。"
      },
      {
        "text": "not only",
        "role": "连接词",
        "phonetic": "nɒt ˈəʊnli",
        "meaning": "不仅",
        "note": "与后面的 but also 构成并列连词，连接两个并列的谓语。"
      },
      {
        "text": "broadens",
        "role": "谓语",
        "phonetic": "ˈbrɔːdnz",
        "meaning": "拓宽",
        "note": "broaden 的第三人称单数形式，与主语 Reading 保持一致。"
      },
      {
        "text": "our horizons,",
        "role": "宾语",
        "phonetic": "ˈaʊə həˈraɪznz",
        "meaning": "我们的视野",
        "note": "broaden one's horizons 是固定搭配；horizon 表示“眼界；视野”时常用复数。"
      },
      {
        "text": "but also",
        "role": "连接词",
        "phonetic": "bʌt ˈɔːlsəʊ",
        "meaning": "而且；还",
        "note": "not only...but also... 连接并列成分；连接主语时，谓语遵循就近原则。"
      },
      {
        "text": "allows",
        "role": "谓语",
        "phonetic": "əˈlaʊz",
        "meaning": "使能够；允许",
        "note": "allow sb. to do sth. 允许/让某人做某事；allow doing sth. 允许做某事。"
      },
      {
        "text": "us",
        "role": "宾语",
        "phonetic": "ʌs",
        "meaning": "我们",
        "note": "人称代词宾格，作 allows 的宾语。"
      },
      {
        "text": "to relax",
        "role": "补语",
        "phonetic": "tə rɪˈlæks",
        "meaning": "放松",
        "note": "不定式作宾语补足语：allow us to relax。"
      }
    ],
    "notes": [
      {
        "title": "not only...but also... 的并列",
        "body": "它连接两个并列成分，本句连接 broadens 和 allows 两个谓语。连接主语时谓语遵循就近原则：Not only the students but also the teacher likes it."
      },
      {
        "title": "broaden one's horizons",
        "body": "意为“开阔视野”，是议论文和书面表达中的高分短语。horizon 单数可指“地平线”，表示“眼界”时多用复数 horizons。"
      },
      {
        "title": "allow 的两种结构",
        "body": "allow sb. to do sth. 允许某人做某事；allow doing sth. 允许做某事。注意不能说 allow sb. do sth.；allow 后也不能直接接 to do。"
      }
    ],
    "translateNote": "中文的“不仅……还……”在英文里用 not only...but also...；not only 放在句首连接分句时，前一个分句要部分倒装，本句连接的是谓语，所以不倒装。",
    "source": "curated"
  },
  {
    "id": "ai",
    "zh": "人工智能正在改变我们学习和工作的方式。",
    "en": "Artificial intelligence is changing the way we learn and work.",
    "structure": "主干：Artificial intelligence + is changing + the way。the way 后接省略了 that/in which 的定语从句。",
    "chunks": [
      {
        "text": "Artificial intelligence",
        "role": "主语",
        "phonetic": "ˌɑːtɪˈfɪʃl ɪnˈtelɪdʒəns",
        "meaning": "人工智能",
        "note": "不可数名词短语，缩写 AI；作主语时谓语用单数。"
      },
      {
        "text": "is changing",
        "role": "谓语",
        "phonetic": "ɪz ˈtʃeɪndʒɪŋ",
        "meaning": "正在改变",
        "note": "现在进行时 be + doing，表示当前正在发生的变化。"
      },
      {
        "text": "the way",
        "role": "宾语",
        "phonetic": "ðə weɪ",
        "meaning": "方式",
        "note": "作 changing 的宾语；后面接定语从句说明“什么方式”。"
      },
      {
        "text": "we learn and work",
        "role": "定语",
        "phonetic": "wi lɜːn ənd wɜːk",
        "meaning": "我们学习和工作的",
        "note": "修饰 the way 的定语从句，省略了关系词 that 或 in which；learn 和 work 并列。"
      }
    ],
    "notes": [
      {
        "title": "the way 后面的定语从句",
        "body": "the way (that/in which) we learn and work。关系词在从句中作方式状语，可用 that、in which，也可以省略；不能用 how 引导定语从句。"
      },
      {
        "title": "现在进行时表变化",
        "body": "is changing 强调“正在改变”。议论文开头常用它引出话题：Technology is changing the way we live."
      },
      {
        "title": "artificial intelligence",
        "body": "artificial 意为“人工的”，intelligence 是“智能；智力”。AI 是不可数名词，作主语时谓语用单数：AI is...。"
      }
    ],
    "translateNote": "“我们学习和工作的方式”可用 the way we learn and work，也可以用 the way in which we learn and work；不要写成 the way how we learn and work。",
    "source": "curated"
  }
];

export const curatedSentences: CuratedSentence[] = curatedInput.map((item) => ({
  ...item,
  chunks: item.chunks.map((chunk, index) => ({ ...chunk, id: `${item.id}-c${index + 1}` })),
})) as CuratedSentence[];

export interface DailyQuote { en: string; zh: string; tag: string; }

export const dailyQuotes: DailyQuote[] = [
  {
    "en": "Small steps every day add up to big progress.",
    "zh": "每天一小步，终会汇成大步前进。",
    "tag": "成长"
  },
  {
    "en": "The best way to predict the future is to create it.",
    "zh": "预测未来最好的方式，就是去创造它。",
    "tag": "行动"
  },
  {
    "en": "Mistakes are proof that you are trying.",
    "zh": "犯错，恰恰证明你在尝试。",
    "tag": "勇气"
  },
  {
    "en": "The more you practice, the more confident you become.",
    "zh": "练得越多，你就越自信。",
    "tag": "练习"
  },
  {
    "en": "It's not about being perfect; it's about being brave enough to speak.",
    "zh": "重要的不是完美，而是有勇气开口。",
    "tag": "开口"
  },
  {
    "en": "Every expert was once a beginner.",
    "zh": "每个高手，都曾是初学者。",
    "tag": "成长"
  },
  {
    "en": "Don't wait for the right moment. Take a breath and begin.",
    "zh": "别等完美的时机。深呼吸，然后开始。",
    "tag": "行动"
  },
  {
    "en": "A different language is a different vision of life.",
    "zh": "多掌握一门语言，就多一种看世界的方式。",
    "tag": "视野"
  }
];

export function normalizeSentence(value: string): string {
  return value.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function findCuratedByZh(input: string): CuratedSentence | undefined {
  const clean = input.replace(/\s+/g, '').replace(/[?？!！。.]+$/g, '');
  return curatedSentences.find((item) => item.zh.replace(/\s+/g, '').replace(/[?？!！。.]+$/g, '') === clean);
}

export function findCuratedByEn(input: string): CuratedSentence | undefined {
  const key = normalizeSentence(input);
  return curatedSentences.find((item) => normalizeSentence(item.en) === key);
}