/** 句点的共享数据类型。课程内容与 UI 通过这里解耦。 */

export type Accent = 'en-US' | 'en-GB';
export type ThemeColor = 'lime' | 'coral' | 'sky' | 'violet' | 'yellow';

export type SkinTone = 'fair' | 'warm' | 'tan';
export type HairStyle = 'short' | 'bob' | 'ponytail' | 'buns';
export type HairColor = 'ink' | 'chestnut' | 'honey' | 'coral' | 'violet';
export type OutfitColor = 'lime' | 'sky' | 'coral' | 'violet' | 'yellow';
export type PlayerAccessory = 'none' | 'glasses' | 'headphones' | 'star' | 'flower';

/** 三位伙伴在故事里的称呼（存完整名字；默认值见 identity.ts）。 */
export interface CharacterNames {
  zhixia: string;
  yuan: string;
  suyao: string;
}

/** 主角的可视化形象：在「人物工坊」里自由搭配。 */
export interface PlayerLook {
  skin: SkinTone;
  hairStyle: HairStyle;
  hairColor: HairColor;
  outfitColor: OutfitColor;
  accessory: PlayerAccessory;
}

/** 人物工坊上传的自定义立绘（data URL，仅本机存储）。key 为 player 或三位伙伴 id。 */
export interface CustomPortraits {
  player?: string;
  playerAvatar?: string;
  zhixia?: string;
  yuan?: string;
  suyao?: string;
}

export interface UserProfile {
  name: string;
  dailyGoal: number;
  accent: Accent;
  speechRate: number;
  onboarded: boolean;
  /** 可自定义的伙伴名字；所有剧情文本和界面称呼都会同步替换 */
  characterNames: CharacterNames;
  /** 主角自定义形象 */
  playerLook: PlayerLook;
  /** 人物工坊上传的立绘；为空时使用内置立绘 */
  customPortraits: CustomPortraits;
}

/* ---------- 系统课程 ---------- */

export type LessonCardBadge = '核心规则' | '易错点' | '记忆口诀' | '对比例句' | '高考链接' | '用法拓展';

export interface LessonExample {
  en: string;
  zh: string;
}

export interface LessonCard {
  badge: LessonCardBadge;
  title: string;
  body: string;
  examples?: LessonExample[];
}

export interface Lesson {
  id: string;
  title: string;
  hook: string;
  objective: string;
  minutes: number;
  cards: LessonCard[];
  exerciseIds: string[];
}

export interface Unit {
  id: string;
  title: string;
  subtitle: string;
  color: ThemeColor;
  lessons: Lesson[];
}

/* ---------- 实战题库 ---------- */

export type ExerciseKind = 'choice' | 'fill' | 'translate';

export interface Exercise {
  id: string;
  /** choice=单选；fill=单空语法填空；translate=中译英 */
  kind: ExerciseKind;
  tag: string;
  difficulty: 1 | 2 | 3;
  /** 题干 / 中文原句。需要挖空的地方统一用 ___ 表示 */
  prompt: string;
  /** 可选的补充语境（短文 / 对话） */
  stem?: string;
  /** 仅 choice 使用 */
  options?: string[];
  /** 标准答案；translate 类型为参考译文 */
  answer: string;
  /** 其他可接受答案（大小写、标点由判题器统一处理） */
  accepted?: string[];
  hint?: string;
  /** 详细解析，需说明为什么对、为什么错 */
  explanation: string;
  /** 知识点标签，如「定语从句 · 关系代词」 */
  knowledge: string;
}

export type SetIcon = 'zap' | 'target' | 'pen' | 'scan' | 'layers';

export interface ExerciseSet {
  id: string;
  title: string;
  description: string;
  color: ThemeColor;
  icon: SetIcon;
  minutes: number;
  questionIds: string[];
}

/* ---------- 翻译与拆句 ---------- */

export type ChunkRole = '主语' | '谓语' | '系动词' | '宾语' | '表语' | '定语' | '状语' | '补语' | '连接词' | '引导词' | '从句' | '介词短语' | '不定式' | '动名词' | '分词' | '固定搭配' | '独立成分' | '主谓' | '谓语+宾语' | '谓语+表语' | '名词短语' | '并列结构' | '其他';

export interface WordGloss {
  word: string;
  lemma?: string;
  posLabel: string;
  phonetic?: string;
  zh?: string;
  note?: string;
  known: boolean;
}

export interface SentenceChunk {
  id: string;
  text: string;
  role: ChunkRole;
  phonetic?: string;
  meaning: string;
  note: string;
  color?: ThemeColor;
  words?: WordGloss[];
}

export interface GrammarNote {
  title: string;
  body: string;
}

export interface SentenceAnalysis {
  /** 引擎：curated=人工精讲；local=离线拆句；ai=可选 AI 深度拆解 */
  source: 'curated' | 'local' | 'ai';
  zh: string;
  en: string;
  chunks: SentenceChunk[];
  structure: string;
  notes: GrammarNote[];
  translateNote?: string;
}

/* ---------- 游戏 ---------- */

export interface ReorderPuzzle {
  id: string;
  tokens: string[];
  hint: string;
  explanation: string;
  level: number;
}

export interface ListeningQuestion {
  id: string;
  sentence: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface ReadingQuestion {
  id: string;
  passage: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

/* ---------- 英语 Galgame · 放课后的英语社 ---------- */

export type RouteId = 'stage' | 'broadcast' | 'editorial';
export type BondCharacterId = 'zhixia' | 'yuan' | 'suyao';
export type SpeakerId = BondCharacterId | 'player' | 'narrator';
export type CharacterExpression = 'neutral' | 'smile' | 'surprised' | 'shy' | 'serious' | 'sad' | 'smug' | 'thinking';
export type SceneId = 'gate' | 'clubroom' | 'classroom' | 'rooftop' | 'library' | 'studio' | 'stage' | 'night';

export interface StoryTip {
  title: string;
  body: string;
  example?: string;
}

export interface StoryEffect {
  character?: BondCharacterId;
  delta?: number;
  route?: RouteId;
  note?: string;
}

export interface StoryChoice {
  id: string;
  /** 玩家说出的英文台词（选项主体） */
  en: string;
  /** 英文台词的中文提示，帮助高中生理解 */
  zh: string;
  effect?: StoryEffect;
  /** 选择后角色的即时回应 */
  response: string;
  responseEn?: string;
  responseSpeaker?: SpeakerId;
  next: string;
  quality?: 'best' | 'ok' | 'ouch';
}

export interface StoryNode {
  id: string;
  speaker: SpeakerId;
  text: string;
  expression?: CharacterExpression;
  scene?: SceneId;
  /** 这一幕重点朗读的英文；不填时由播放器从 text 中提取英文片段 */
  en?: string;
  tip?: StoryTip;
  choices?: StoryChoice[];
  next?: string | null;
}

export interface StoryChapter {
  id: string;
  order: number;
  label: string;
  title: string;
  subtitle: string;
  summary: string;
  scene: SceneId;
  color: ThemeColor;
  minutes: number;
  /** 字符串=所有路线同一起点；对象=按路线（或 default）选择起点 */
  start: string | { default?: string; stage?: string; broadcast?: string; editorial?: string };
  nodes: StoryNode[];
}

export interface StoryRoute {
  id: RouteId;
  character: BondCharacterId;
  label: string;
  title: string;
  blurb: string;
  color: ThemeColor;
}

export interface StoryProgress {
  completedChapters: string[];
  route: RouteId | null;
  bonds: Record<BondCharacterId, number>;
  lastChapterId: string | null;
  lastNodeId: string | null;
  flags: string[];
  collectedTips: string[];
  endingsSeen: string[];
}

/* ---------- 本地进度 ---------- */

export interface DailyRecord {
  xp: number;
  sentences: number;
  correct: number;
  /** 今天已答对过的题目 id，避免同一道题重复刷任务进度 */
  correctIds: string[];
  voiceBest: number;
  games: number;
  practiceSets: number;
  chestClaimed: boolean;
  /** 今晚在酒馆聊了几句（用于每日经验与默契上限） */
  tavernChats: number;
}

export interface ActivityDay {
  date: string;
  xp: number;
}

export interface ProgressState {
  profile: UserProfile;
  xp: number;
  streak: number;
  lastActiveDate: string | null;
  activeDates: string[];
  daily: Record<string, DailyRecord>;
  history: ActivityDay[];
  completedLessons: string[];
  solved: Record<string, { correct: boolean; attempts: number; lastAt: number }>;
  mistakes: string[];
  bookmarks: string[];
  analyzedSentences: string[];
  vocab: { word: string; zh: string; phonetic?: string; addedAt: number }[];
  voiceSessions: number;
  sentencesAnalyzed: number;
  gamesPlayed: number;
  bestReorder: number;
  bestListen: number;
  voiceHistory: { date: string; score: number; sentence: string }[];
  dailyChestDates: string[];
  /** 近期的题组完成记录；setId 为 daily 或 exerciseSets 的 id */
  setCompletions: { setId: string; date: string; correct: number; total: number }[];
  /** 最近一次从拆句台/每日一句带到口语页的句子（持久化，刷新不丢） */
  voiceDraft?: { en: string; zh?: string } | null;
  /** 从收藏/首页带到拆句台的草稿 */
  labDraft?: { mode: 'zh' | 'en'; text: string } | null;
  /** 「放课后的英语社」故事进度 */
  story: StoryProgress;
}

export type FinishGamePayload = { type: 'reorder' | 'listen'; score: number; correct: number; total: number };
/* ---------- 放学后茶话会（陪聊） ---------- */

export type TalkQuality = 'best' | 'ok';

export interface TalkReply {
  en: string;
  zh: string;
  /** 选了这句之后，角色回的下一句 */
  replyEn: string;
  replyZh: string;
  /** 选完后展示的语用小贴士 */
  note: string;
  quality: TalkQuality;
  bond: number;
}

export interface TalkTurn {
  id: string;
  /** 角色在本轮抛出的英文话 */
  en: string;
  zh: string;
  replies: TalkReply[];
}

export interface TalkTopic {
  id: string;
  character: BondCharacterId;
  title: string;
  subtitle: string;
  tag: string;
  scene: SceneId;
  turns: TalkTurn[];
}