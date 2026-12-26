/**
 * 句点 · 系统课程数据
 *
 * 3 个单元 × 3 课 = 9 课：句子骨架 → 从句工坊 → 高级表达。
 * 每课 4 张知识卡（核心规则 / 易错点 / 对比例句 / 记忆口诀或高考链接），
 * 并用 exerciseIds 关联 exercises.ts 中对应的 4 道配套练习。
 * 所有讲解与例句均为原创，面向中国高中生。
 */
import type { Unit } from '../types'

export const units: Unit[] = [
  {
    id: 'unit-skeleton',
    title: '句子骨架',
    subtitle: '五大句型、核心时态与主谓一致——先把英语句子的地基打牢。',
    color: 'lime',
    lessons: [
      {
        id: 'lesson-five-patterns',
        title: '五大基本句型：一切长难句的“母版”',
        hook: '再长的句子，拆到最后也逃不出五种骨架。先把骨架认出来，长难句就不再是一团乱麻。',
        objective: '能辨认 SV、SVP、SVO、SVOO、SVOC 五种基本句型，分清双宾语与宾语补足语，并养成“先找谓语”的读句、写句习惯。',
        minutes: 8,
        cards: [
          {
            badge: '核心规则',
            title: '五种骨架，先认清“必备零件”',
            body: '英语句子的基本句型只有五种，区别在于动词后面“跟什么”：① SV（主语 + 不及物动词）：动作自己完成，后面不需要宾语。② SVP（主语 + 系动词 + 表语）：系动词后的形容词或名词说明主语“是什么、怎么样”。③ SVO（主语 + 及物动词 + 宾语）。④ SVOO（主语 + 动词 + 间接宾语 + 直接宾语）：两个宾语分别指“人”和“物”。⑤ SVOC（主语 + 动词 + 宾语 + 宾语补足语）：补语说明宾语的状态、身份或动作。',
            examples: [
              { en: 'The sun rises in the east.', zh: '太阳从东方升起。（SV：rise 是不及物动词，in the east 是状语）' },
              { en: 'The soup tastes a little salty.', zh: '这汤尝起来有点咸。（SVP：taste 是系动词，salty 作表语）' },
              { en: 'She lent me her umbrella.', zh: '她把伞借给了我。（SVOO：me 是间接宾语，her umbrella 是直接宾语）' },
              { en: 'The news made everyone excited.', zh: '这个消息让每个人都很兴奋。（SVOC：excited 补充说明宾语 everyone 的状态）' },
            ],
          },
          {
            badge: '易错点',
            title: '双宾语还是宾补？看“能不能说通”',
            body: 'SVOO 的两个宾语之间没有“主语—谓语”关系，常可改写成“动词 + 直接宾语 + to/for + 间接宾语”：lent me her umbrella → lent her umbrella to me。SVOC 的宾语和补语之间却存在逻辑上的主谓关系：everyone 是 excited 的，所以 excited 是宾补。另一个高频陷阱是系动词后接形容词：The soup tastes good.（√）不能说 tastes well，因为 well 作形容词时只表示“身体好”，不能表示“味道好”。',
            examples: [
              { en: 'He asked me a question.', zh: '他问了我一个问题。（SVOO：me 和 a question 是双宾语）' },
              { en: 'He asked me to close the window.', zh: '他让我关上窗户。（SVOC：to close the window 补充说明宾语 me 的动作）' },
              { en: 'The flowers smell sweet.', zh: '这些花闻起来很香。（系动词 smell + 形容词作表语，不用 sweetly）' },
            ],
          },
          {
            badge: '对比例句',
            title: '同一个动词，句型可能大变身',
            body: '判断句型不能只背“动词表”，要看这个动词在句子里实际带了什么。以 find、ask 为例：后面跟“人 + 物”时是双宾语；跟“人 + to do / 形容词”时，后面的成分是在补充说明“人”，就是宾语补足语。',
            examples: [
              { en: 'We found him a seat near the window.', zh: '我们在窗边给他找了个座位。（SVOO：a seat 是直接宾语）' },
              { en: 'We found him fast asleep in the armchair.', zh: '我们发现他在扶手椅上睡着了。（SVOC：asleep 说明 him 的状态）' },
              { en: 'We keep our classroom clean every day.', zh: '我们每天保持教室干净。（SVOC：clean 是宾语补足语）' },
            ],
          },
          {
            badge: '高考链接',
            title: '读句写句，先问“谁 + 做什么”',
            body: '高考语法填空和写作都离不开句型意识：一个分句只能有一个谓语动词，除非有连词连接或改用非谓语。读长难句时，先圈出谓语动词，再找主语和宾语，把定语、状语等修饰成分先放一边；写句子时，先搭主干，再添枝叶。',
            examples: [
              { en: 'When the bell rang, the students rushed out of the classroom.', zh: '铃声一响，学生们就冲出了教室。（rang 是从句谓语，rushed 是主句谓语）' },
              { en: 'The boy standing by the window is my cousin.', zh: '站在窗边的那个男孩是我表哥。（is 是谓语，standing 是非谓语，不作谓语）' },
              { en: 'He studied hard and passed the exam.', zh: '他努力学习，通过了考试。（and 连接两个并列谓语 studied 和 passed）' },
            ],
          },
        ],
        exerciseIds: ['q-patterns-taste', 'q-patterns-excited', 'q-patterns-svoo', 'q-patterns-story'],
      },
      {
        id: 'lesson-tenses',
        title: '时态：先看时间，再看动作',
        hook: '一道题里冒出两个动词，时态就开始“打架”。别慌，把时间线画出来，答案就藏在线上。',
        objective: '掌握一般时、进行时、完成时的核心用法，能根据时间状语和上下文准确选择时态，尤其要分清现在完成时与一般过去时、过去完成时，并掌握“主将从现”。',
        minutes: 9,
        cards: [
          {
            badge: '核心规则',
            title: '三种“时间视角”：一般、进行、完成',
            body: '一般时陈述事实、习惯或发生在过去的动作；进行时强调“某一时刻正在进行”；完成时强调“截止某一时间点已经完成”，现在完成时还特别强调对现在的影响。做题时先找时间状语，再判断动作与“现在”有没有联系。',
            examples: [
              { en: 'She goes to the school library every Friday afternoon.', zh: '她每周五下午都去学校图书馆。（一般现在时：习惯）' },
              { en: 'I was reviewing my notes when you called me.', zh: '你给我打电话时，我正在复习笔记。（过去进行时：那一刻正在发生）' },
              { en: 'I have finished my homework, so I can go out to play now.', zh: '我已经写完作业了，所以现在可以出去玩。（现在完成时：对现在的影响）' },
              { en: 'I finished my homework an hour ago.', zh: '我一小时前就写完作业了。（一般过去时：只陈述过去的事实）' },
            ],
          },
          {
            badge: '易错点',
            title: '看到这些“路标”，别用错时态',
            body: '① 现在完成时不能与明确的过去时间状语连用：yesterday、last week、in 2019、three days ago 都要用一般过去时。② “过去的过去”用过去完成时，常见路标有 by the time + 一般过去时、by the end of last term、before 等。③ if、unless、when、until、as soon as 等引导的时间、条件状语从句，用一般现在时表示将来（主将从现）；但 if 引导宾语从句表示“是否”时，该用将来时还得用将来时。',
            examples: [
              { en: 'By the time we arrived at the cinema, the film had already begun.', zh: '我们到达电影院时，电影已经开始了。（begun 发生在 arrived 之前）' },
              { en: 'If it rains tomorrow, we will stay at home.', zh: '如果明天下雨，我们就待在家里。（从句用一般现在时表将来）' },
              { en: 'I have lived here since 2020.', zh: '我从 2020 年起就住在这里。（since + 过去时间点，主句用现在完成时）' },
              { en: 'I moved here in 2020.', zh: '我 2020 年搬到这里。（in 2020 是明确的过去时间，用一般过去时）' },
            ],
          },
          {
            badge: '对比例句',
            title: '现在完成时 vs 一般过去时：差在“有没有后来”',
            body: '现在完成时说的是“过去发生、现在还在意”的事；一般过去时只把过去的事当作一个已经结束的故事来讲。常与现在完成时连用的有 already、yet、just、ever、never、since、for、so far、recently、in the past few years；常与一般过去时连用的有 yesterday、last night、ago、in 2019、just now。',
            examples: [
              { en: 'He has lived in Beijing for ten years.', zh: '他住在北京十年了。（现在仍住在北京）' },
              { en: 'He lived in Beijing for ten years.', zh: '他曾在（某时）北京住了十年。（现在是否还住并不确定）' },
              { en: 'I saw the film last night.', zh: '我昨晚看了那部电影。（last night 是明确的过去时间）' },
            ],
          },
          {
            badge: '记忆口诀',
            title: '固定句型里的“时态密码”',
            body: '高考常把时态放进固定句型里考：① It is / This is the first (second...) time that ... 用现在完成时；若前面是 It was，则用过去完成时。② It is / has been + 时间段 + since + 一般过去时。③ by the end of + 将来时间，主句常用将来完成时。④ 按时刻表、日程安排将要发生的动作（车次、课程、会议等）常用一般现在时表将来。',
            examples: [
              { en: 'It is the first time that I have visited the science museum.', zh: '这是我第一次参观科学博物馆。' },
              { en: 'It was the first time that I had seen such a wonderful performance.', zh: '那是我第一次看到这么精彩的演出。' },
              { en: 'It is three years since he joined the army.', zh: '他参军已经三年了。' },
              { en: 'The train to Shanghai leaves at 8:30 tomorrow morning.', zh: '去上海的火车明天上午 8:30 发车。（按时刻表用一般现在时表将来）' },
            ],
          },
        ],
        exerciseIds: ['q-tenses-begin', 'q-tenses-left', 'q-tenses-light', 'q-tenses-first-visit'],
      },
      {
        id: 'lesson-agreement',
        title: '主谓一致：谓语只跟“真正的主语”走',
        hook: '主语后面拖家带口，谓语到底跟谁走？先找到“核心名词”，再决定动词的单复数。',
        objective: '掌握主谓一致的语法一致、意义一致和就近一致原则，识破 together with、the number of、one of 等常考陷阱。',
        minutes: 8,
        cards: [
          {
            badge: '核心规则',
            title: '主谓一致的三条“裁判规则”',
            body: '① 语法一致：主语是单数，谓语用单数；主语是复数，谓语用复数。② 意义一致：主语形式是复数但表示一个整体（时间、金钱、距离、书名等）时，谓语用单数；people、police、cattle 等集合名词作主语时，谓语用复数；“the + 形容词”表示一类人时，谓语用复数。③ 就近一致：either...or...、neither...nor...、not only...but also...、not...but...、or、there be 等结构中，谓语与离它最近的主语保持一致。',
            examples: [
              { en: 'Twenty years is a long time.', zh: '二十年是一段很长的时间。（时间看作整体，谓语用单数）' },
              { en: 'The police are looking for the missing child.', zh: '警察正在寻找那个走失的孩子。（police 作主语，谓语用复数）' },
              { en: 'Neither the teacher nor the students were late.', zh: '老师和学生们都没有迟到。（就近与 the students 一致）' },
              { en: 'The injured were sent to hospital immediately.', zh: '伤员被立刻送往医院。（the + 形容词表示一类人，谓语用复数）' },
            ],
          },
          {
            badge: '易错点',
            title: '当心主语身后的“小尾巴”',
            body: '主语后面跟 together with、along with、as well as、besides、including、rather than、like 等成分时，谓语仍与原来的主语一致，别被紧跟其后的名词带偏。each 作同位语时谓语跟复数主语走，作主语时谓语用单数。',
            examples: [
              { en: 'The teacher, together with his students, is visiting the museum.', zh: '老师正和学生们一起参观博物馆。（主语是 the teacher）' },
              { en: 'The students each have a dictionary.', zh: '学生们每人有一本词典。（each 是同位语，主语是 the students）' },
              { en: 'Each of the students has a dictionary.', zh: '每个学生都有一本词典。（each 作主语，谓语用单数）' },
              { en: 'The teacher as well as the students was invited to the party.', zh: '老师和学生们都应邀参加了聚会。（主语是 the teacher）' },
            ],
          },
          {
            badge: '对比例句',
            title: '数量表达：谁在决定谓语？',
            body: 'a number of 表示“许多”，主语是后面的复数名词，谓语用复数；the number of 表示“……的数量”，主语是 number，谓语用单数。percent / half / most / the rest of 等作主语时，谓语由 of 后面的名词决定：of 后是不可数名词或单数名词用单数，是复数名词用复数。',
            examples: [
              { en: 'The number of students in our school is increasing.', zh: '我们学校的学生人数在不断增长。' },
              { en: 'A number of students are interested in the lecture.', zh: '许多学生对这场讲座感兴趣。' },
              { en: 'Seventy percent of the surface of the earth is covered with water.', zh: '地球表面百分之七十被水覆盖。（surface 为单数概念）' },
              { en: 'Seventy percent of the students in our class are girls.', zh: '我们班百分之七十的学生是女生。（students 为复数）' },
            ],
          },
          {
            badge: '记忆口诀',
            title: '“去尾巴、找核心、再定数”',
            body: '做题时先划掉主语后面的附加成分，圈出核心主语，再判断该用单数还是复数谓语。另外几条常考规则：every / each / no 修饰的两个单数主语即使由 and 连接，谓语也用单数；many a + 单数名词，谓语用单数；one of + 复数名词 + 关系代词 + 谓语常用复数，但 the only one of + 复数名词 + 关系代词 + 谓语用单数。',
            examples: [
              { en: 'Every boy and every girl has a chance to join the club.', zh: '每个男孩和女孩都有机会加入这个社团。' },
              { en: 'Many a student has been to the science museum.', zh: '许多学生都去过科学博物馆。' },
              { en: 'He is one of the students who have passed the exam.', zh: '他是通过考试的学生之一。（who 指代 students）' },
              { en: 'He is the only one of the students who has passed the exam.', zh: '他是学生中唯一通过考试的人。（who 指代 the only one）' },
            ],
          },
        ],
        exerciseIds: ['q-agreement-teacher', 'q-agreement-number', 'q-agreement-only-one', 'q-agreement-girls'],
      },
    ],
  },
  {
    id: 'unit-clauses',
    title: '从句工坊',
    subtitle: '宾语、定语、状语三大从句，学会把简单句“焊接”成复合句。',
    color: 'sky',
    lessons: [
      {
        id: 'lesson-object-clauses',
        title: '宾语从句：把一整句话“装进”动词',
        hook: '“我想知道你在做什么。”这句话里，动词 know 的宾语不是“什么”，而是一整句话。',
        objective: '掌握宾语从句的引导词、陈述语序和时态呼应，能正确使用 whether/if、that 及特殊疑问词引导宾语从句。',
        minutes: 9,
        cards: [
          {
            badge: '核心规则',
            title: '宾语从句“三要素”：引导词、语序、时态',
            body: '① 引导词：陈述句用 that（无意义、不作成分，口语中常省略）；一般疑问句用 whether / if；特殊疑问句用原来的疑问词。② 语序：一律用陈述语序（主语在前、谓语在后），不能用问句语序。③ 时态：主句是现在时，从句时态按实际需要；主句是过去时，从句一般用相应的过去时态。',
            examples: [
              { en: 'I wonder whether he will come to the party.', zh: '我想知道他是否会来参加聚会。' },
              { en: 'Could you tell me where the nearest bank is?', zh: '你能告诉我最近的银行在哪里吗？（陈述语序，不能写成 where is the nearest bank）' },
              { en: 'She said that she had seen the film.', zh: '她说她已经看过那部电影了。（主句过去时 → 从句用过去完成时）' },
            ],
          },
          {
            badge: '易错点',
            title: 'whether 和 if 并不是“万能互换”',
            body: '表示“是否”时，whether 和 if 在动词后的宾语从句中常可互换，但以下情况只能用 whether：① 与 or not 连用（如 whether or not / whether ... or not）；② 放在介词后面；③ 引导主语从句或表语从句；④ 后接不定式。另外，if 还可以引导条件状语从句（如果），whether 不能。',
            examples: [
              { en: 'We haven\'t decided whether or not to hold the class meeting.', zh: '我们还没有决定是否召开班会。（与 or not 连用，用 whether）' },
              { en: 'It all depends on whether we have enough time.', zh: '这完全取决于我们是否有足够的时间。（介词后只用 whether）' },
              { en: 'If it rains tomorrow, we will stay at home.', zh: '如果明天下雨，我们就待在家里。（if 引导条件状语从句）' },
            ],
          },
          {
            badge: '对比例句',
            title: '时态呼应也有“例外”',
            body: '主句是过去时，宾语从句通常用过去时态；但如果从句说的是客观真理、自然规律或至今仍然成立的事实，仍然用一般现在时。另注意：Could you tell me...? 中的 could 只表示委婉语气，不是过去时，从句按实际情况选时态。',
            examples: [
              { en: 'The teacher told us that the earth goes around the sun.', zh: '老师告诉我们地球绕着太阳转。（客观真理用一般现在时）' },
              { en: 'He said that he would come back the next day.', zh: '他说他第二天会回来。（主句过去时 → 从句用过去将来时）' },
              { en: 'Could you tell me when the train leaves?', zh: '你能告诉我火车什么时候发车吗？（could 表委婉，不表示过去）' },
            ],
          },
          {
            badge: '用法拓展',
            title: '否定转移与“缺什么补什么”',
            body: '① 否定转移：I think / believe / suppose / expect 等后的宾语从句表示否定时，否定词常转移到主句：I don\'t think he is right.（不说 I think he isn\'t right.）② 选择引导词看从句“缺什么”：成分和意义都不缺 → that；不缺成分但缺“是否” → whether/if；缺主语、宾语、状语等 → 相应的疑问词。③ 主句是过去时，从句用相应的过去时态（如过去进行时、过去完成时、过去将来时）。',
            examples: [
              { en: 'I don\'t think he will agree with us.', zh: '我认为他不会同意我们。（否定转移到主句）' },
              { en: 'I don\'t know what he said at the meeting.', zh: '我不知道他在会上说了什么。（said 缺宾语 → what）' },
              { en: 'I don\'t know whether he said anything at the meeting.', zh: '我不知道他是否在会上说了什么。（从句成分完整，缺“是否” → whether/if）' },
            ],
          },
        ],
        exerciseIds: ['q-objclause-hospital', 'q-objclause-earth', 'q-objclause-whether', 'q-objclause-dialogue'],
      },
      {
        id: 'lesson-relative-clauses',
        title: '定语从句：给名词贴上“说明标签”',
        hook: '一个名词后面跟上一整句话来修饰它——定语从句就像给名词贴上一张说明标签。',
        objective: '能根据“先行词 + 从句缺什么”选择关系代词或关系副词，掌握 whose、介词 + which/whom 与非限制性定语从句等高频考点。',
        minutes: 10,
        cards: [
          {
            badge: '核心规则',
            title: '两步锁定关系词：找先行词，看缺什么',
            body: '第一步：找到被修饰的名词或代词（先行词），判断它指人、指物还是指时间、地点、原因。第二步：把先行词“代回”从句，看从句缺什么成分。缺主语、宾语或定语 → 用关系代词 who / whom / which / that / whose；从句成分完整，只缺时间、地点或原因状语 → 用关系副词 when / where / why。',
            examples: [
              { en: 'The girl who is standing under the tree is my cousin.', zh: '站在树下的那个女孩是我表妹。（缺主语，指人 → who）' },
              { en: 'This is the school where my father once studied.', zh: '这是我父亲曾经学习过的学校。（成分完整，缺地点状语 → where）' },
              { en: 'I still remember the day when I first came to this school.', zh: '我仍然记得第一次来这所学校的那一天。（缺时间状语 → when）' },
              { en: 'That is the reason why he was late.', zh: '那就是他迟到的原因。（缺原因状语 → why）' },
            ],
          },
          {
            badge: '易错点',
            title: '先行词是地点、时间，不一定用 where / when',
            body: '关系副词 when、where、why 在从句中作状语，从句本身不缺主语或宾语；如果从句的及物动词缺宾语，就必须用关系代词 that/which。判断依据是“从句缺什么”，而不是先行词“是什么”。',
            examples: [
              { en: 'This is the factory that/which I visited last year.', zh: '这是我去年参观过的那家工厂。（visited 缺宾语 → that/which）' },
              { en: 'This is the factory where I worked last year.', zh: '这是我去年工作过的那家工厂。（worked 不及物，缺地点状语 → where）' },
              { en: 'I\'ll never forget the days that/which we spent together.', zh: '我永远不会忘记我们一起度过的那些日子。（spent 缺宾语 → that/which）' },
              { en: 'I\'ll never forget the days when we lived together.', zh: '我永远不会忘记我们一起生活的那段日子。（lived 不缺宾语 → when）' },
            ],
          },
          {
            badge: '用法拓展',
            title: 'whose、介词 + which/whom 与非限制性定语从句',
            body: '① whose 表示所属关系，后面必须紧跟名词：whose + 名词 = the + 名词 + of whom/which。② 介词提前时，指物用 which，指人用 whom，不能用 that 或 who。③ 非限制性定语从句用逗号与主句隔开，不能用 that；which 可以指代整个主句的内容。',
            examples: [
              { en: 'The boy whose father is a doctor is our monitor.', zh: '那个父亲是医生的男孩是我们的班长。' },
              { en: 'The man with whom I talked just now is our new teacher.', zh: '刚才和我谈话的那位男士是我们的新老师。（介词 with 后指人用 whom）' },
              { en: 'The house in which we live is very old.', zh: '我们住的那座房子很旧了。（= the house which/that we live in）' },
              { en: 'He failed the driving test again, which made his parents disappointed.', zh: '他驾驶考试又没通过，这让他父母很失望。（which 指代整个主句）' },
            ],
          },
          {
            badge: '记忆口诀',
            title: '只能用 that 的“特殊名单”',
            body: '先行词是 all、everything、nothing、anything、little、much 等不定代词，或被 the only、the very、the last、the first、序数词、最高级修饰时，常用 that 而不用 which；先行词既有人又有物时，也用 that。当关系代词在从句中作宾语时，that/which 可以省略。另外，as 也可以引导非限制性定语从句，常表示“正如”，可放在句首。',
            examples: [
              { en: 'This is the best film that I have ever seen.', zh: '这是我看过的最好的一部电影。（最高级修饰先行词，用 that）' },
              { en: 'All that we can do is to wait patiently.', zh: '我们能做的就是耐心等待。（先行词是不定代词 all）' },
              { en: 'The only thing that we need is a quiet room.', zh: '我们唯一需要的就是一个安静的房间。' },
              { en: 'As we all know, the Great Wall is one of the wonders of the world.', zh: '众所周知，长城是世界奇迹之一。（as 引导非限制性定语从句，置于句首）' },
            ],
          },
        ],
        exerciseIds: ['q-relclause-days', 'q-relclause-whom', 'q-relclause-which', 'q-relclause-girl'],
      },
      {
        id: 'lesson-adverbial-clauses',
        title: '状语从句：逻辑关系的“信号灯”',
        hook: '两个动作之间，是时间、原因、条件，还是让步？连词选对了，句子的逻辑才站得住。',
        objective: '掌握时间、条件、原因、让步、结果、目的状语从句的常用连词，能正确运用“主将从现”和 until、before、however 等高频结构。',
        minutes: 9,
        cards: [
          {
            badge: '核心规则',
            title: '先判断逻辑，再选连词',
            body: '状语从句修饰主句的动词、形容词或整个句子，按逻辑功能可分为：时间（when、while、as、before、after、until、since、as soon as、by the time）；条件（if、unless、as long as、in case）；原因（because、since、as、now that）；让步（although/though、even though、even if、while、whatever、however）；结果（so...that、such...that）；目的（so that、in order that）；地点（where）；方式（as、as if/as though）。',
            examples: [
              { en: 'As soon as the bell rang, the students rushed out of the classroom.', zh: '铃声一响，学生们就冲出了教室。（时间）' },
              { en: 'Unless you work hard, you won\'t make progress.', zh: '除非你努力，否则不会进步。（条件，unless = if...not）' },
              { en: 'Although it was raining heavily, the workers kept on working.', zh: '尽管雨下得很大，工人们仍继续工作。（让步）' },
              { en: 'Where there is a will, there is a way.', zh: '有志者事竟成。（where 引导地点状语从句）' },
            ],
          },
          {
            badge: '易错点',
            title: '主将从现、不能连用与 not...until',
            body: '① 时间、条件状语从句中，用一般现在时表示将来（主将从现）：I will call you as soon as I arrive. 不能说 as soon as I will arrive。② because 和 so、although/though 和 but 不能同时出现在一个句子里，中文里的“因为……所以……”“虽然……但是……”不能逐字照搬。③ not...until... 表示“直到……才……”，主句用非延续性动词的否定式；若主句是延续性动词，则用肯定式加 until（如 He waited until she came back.）。',
            examples: [
              { en: 'I will call you as soon as I arrive in Shanghai.', zh: '我一到上海就给你打电话。（从句用一般现在时）' },
              { en: 'Although he is young, he knows a lot.', zh: '虽然他很年轻，但他懂得很多。（不能写成 Although..., but...）' },
              { en: 'He didn\'t go to bed until his mother came back.', zh: '直到妈妈回来他才去睡觉。' },
            ],
          },
          {
            badge: '对比例句',
            title: 'when / while / as 与 until 的高频句型',
            body: 'while 强调“在……期间”或表示对比，as 强调两个动作同时发生或“随着……”；when 既可指时间点也可指时间段，还常用在“was doing... when...”（正在……这时……）、“had just done... when...”（刚做完……这时……）、“be about to do... when...”（正要做……这时……）中，此时 when 意为“就在这时”，不能换成 while。until 的强调句型和 before 的特殊句型也是高考常客。',
            examples: [
              { en: 'I was doing my homework when the power went off.', zh: '我正在写作业，这时停电了。' },
              { en: 'I was about to give up when my teacher encouraged me.', zh: '我正要放弃，这时老师鼓励了我。' },
              { en: 'It was not until midnight that he finished his work.', zh: '直到半夜他才完成工作。（not...until 的强调句）' },
              { en: 'It will be half a year before we meet again.', zh: '要过半年我们才会再见面。（It will be + 时间段 + before...）' },
            ],
          },
          {
            badge: '记忆口诀',
            title: 'however / whatever 与 so / such',
            body: '① however = no matter how，后面紧跟形容词或副词；whatever = no matter what，后面跟名词或从句，并在从句中充当主语、宾语等成分；whichever 表示“无论哪一个”，有明确的选择范围。② so + 形容词/副词 + that...；such + (a/an) + 形容词 + 名词 + that...。③ It was not long before... 表示“不久就……”。注意 however 作连接副词时意为“然而”，不能像 but 那样连接两个句子。',
            examples: [
              { en: 'However difficult the task is, we must finish it on time.', zh: '无论这项任务多难，我们都必须按时完成。（however + 形容词）' },
              { en: 'Whatever you say, I will not change my mind.', zh: '无论你说什么，我都不会改变主意。（whatever 作 say 的宾语）' },
              { en: 'It was such a moving film that many of us burst into tears.', zh: '这部电影太感人了，我们很多人都哭了。（such + a + 形容词 + 名词）' },
              { en: 'It was not long before the fire was put out.', zh: '不久火就被扑灭了。' },
            ],
          },
        ],
        exerciseIds: ['q-advclause-however', 'q-advclause-arrive', 'q-advclause-before', 'q-advclause-unless'],
      },
    ],
  },
  {
    id: 'unit-advanced',
    title: '高级表达',
    subtitle: '非谓语、倒装强调与虚拟语气——让句子更紧凑、更有力量，也更经得起阅卷老师的推敲。',
    color: 'coral',
    lessons: [
      {
        id: 'lesson-nonfinite',
        title: '非谓语动词：一句一谓语，其余要“变形”',
        hook: '一个句子只能有一个谓语动词。多出来的动词怎么办？让它们“变身”成不定式、动名词或分词。',
        objective: '掌握 to do、doing、done 的形式与句法功能，能按“主动被动、先后顺序、固定搭配”判断非谓语形式。',
        minutes: 10,
        cards: [
          {
            badge: '核心规则',
            title: '一个谓语，其余“变身”',
            body: '一个分句只能有一个谓语动词，其余动词要变成非谓语形式：to do（表目的、将来、未发生）；doing（表主动、进行）；done（表被动、完成）。非谓语动词可以作主语、宾语、定语、状语、补语。判断时先找逻辑主语：逻辑主语与非谓语是主动关系用 doing，被动关系用 done；动作发生在谓语之前且是主动的，用 having done。',
            examples: [
              { en: 'To pass the exam, he studied day and night.', zh: '为了通过考试，他夜以继日地学习。（不定式作目的状语）' },
              { en: 'Hearing the good news, the students jumped with joy.', zh: '听到这个好消息，学生们高兴得跳了起来。（主动、同时 → doing）' },
              { en: 'Seen from the top of the hill, the city looks beautiful.', zh: '从山顶上看，这座城市很美。（城市被看 → done）' },
              { en: 'The problem discussed at the meeting was quite important.', zh: '会上讨论的那个问题相当重要。（problem 被讨论 → done 作定语）' },
            ],
          },
          {
            badge: '易错点',
            title: '主动还是被动？先找逻辑主语',
            body: '非谓语作状语时，它的逻辑主语就是主句的主语。主句主语是“做”这个动作的人或物，就用 doing；是“被做”的对象，就用 done。若逻辑主语与主句主语不一致，就要用独立主格结构或改成状语从句。',
            examples: [
              { en: 'Following the teacher, we walked into the lab.', zh: '跟着老师，我们走进了实验室。（we 主动 follow）' },
              { en: 'Followed by the teacher, we walked into the lab.', zh: '在老师的跟随下，我们走进了实验室。（we 被 follow）' },
              { en: 'Weather permitting, we will go for a picnic tomorrow.', zh: '如果天气允许，我们明天去野餐。（独立主格：weather 是 permitting 的逻辑主语）' },
              { en: 'There being no bus, we had to walk home.', zh: '因为没有公交车，我们只好步行回家。（there be 的独立主格形式）' },
            ],
          },
          {
            badge: '对比例句',
            title: 'to do / doing / done 的时间与语态差别',
            body: '作定语时：to do 表示将来要发生；doing 表示主动、正在进行；done 表示被动、已经完成。作状语时：to do 常表目的；only to do 表示“结果却……”（出乎意料）；having done 表示主动且先于主句谓语发生。',
            examples: [
              { en: 'The meeting to be held tomorrow is very important.', zh: '明天要举行的会议非常重要。（将来）' },
              { en: 'The meeting being held now is about school safety.', zh: '现在正在举行的会议与校园安全有关。（正在进行、被动）' },
              { en: 'The meeting held yesterday was a great success.', zh: '昨天举行的会议非常成功。（已经完成、被动）' },
              { en: 'He hurried to the station, only to find that the train had left.', zh: '他匆匆赶到车站，却发现火车已经开走了。（only to do 表出乎意料的结果）' },
            ],
          },
          {
            badge: '高考链接',
            title: '固定搭配：记忆要成串',
            body: '高考语法填空和写作中的高频搭配：remember / forget + to do（事情还没做）vs + doing（事情已做）；regret to do（遗憾地要说）vs regret doing（后悔做过）；stop to do（停下来去做另一件事）vs stop doing（停止正在做的事）；look forward to doing；devote oneself to doing；have difficulty (in) doing；can\'t help doing（情不自禁）；It is no use doing；It takes sb some time to do；only to do；so as to / in order to do。',
            examples: [
              { en: 'I still remember being taken to the zoo when I was five.', zh: '我仍然记得五岁时被带去动物园的情景。（remember doing；被带去用 being done）' },
              { en: 'Remember to turn off the lights when you leave.', zh: '离开时记得关灯。（事情还没做，用 to do）' },
              { en: 'We can\'t help laughing at his funny performance.', zh: '看到他滑稽的表演，我们忍不住笑了。（can\'t help doing）' },
              { en: 'The boy devoted all his spare time to helping others.', zh: '这个男孩把所有业余时间都用来帮助别人。（devote...to doing）' },
            ],
          },
        ],
        exerciseIds: [
          'q-nonfinite-seen',
          'q-nonfinite-having-finished',
          'q-nonfinite-homework',
          'q-nonfinite-being-taken',
        ],
      },
      {
        id: 'lesson-inversion-emphasis',
        title: '倒装与强调：把重点推到“聚光灯”下',
        hook: '同一句话，换个语序、加个框架，重点就被推到聚光灯下。倒装和强调句，是高考卷上的常客。',
        objective: '掌握否定词与 only 置于句首、so...that、hardly...when 等部分倒装结构，以及 It is/was ... that 强调句的识别与使用。',
        minutes: 9,
        cards: [
          {
            badge: '核心规则',
            title: '部分倒装：把助动词“请到”主语前面',
            body: '部分倒装的结构与一般疑问句相同：助动词 / be 动词 / 情态动词 + 主语 + 谓语其余部分。常见触发条件：① 否定词或半否定词（never、seldom、hardly、scarcely、rarely、little、not until、by no means、in no way、on no account、under no circumstances 等）置于句首；② only + 状语（副词、介词短语、状语从句）置于句首；③ so + 形容词/副词 ... that 结构中的 so 部分置于句首；④ so / neither / nor 表示“也 / 也不”；⑤ not only...but also... 连接两个分句且 not only 置于句首时，前一个分句倒装。',
            examples: [
              { en: 'Never have I seen such a beautiful sunset.', zh: '我从来没有见过这么美的日落。' },
              { en: 'Only when you lose your health do you realize its value.', zh: '只有失去健康时，你才会意识到它的价值。' },
              { en: 'So hard did he work that he passed the exam.', zh: '他学习如此努力，以至于通过了考试。' },
              { en: 'Not only did he finish his own work, but he also helped others.', zh: '他不仅完成了自己的工作，还帮助了别人。（前倒后不倒）' },
            ],
          },
          {
            badge: '易错点',
            title: '倒装的是“助动词”，不是整个谓语',
            body: '句首是否定词时，若谓语是实义动词，要借助 do/does/did 构成倒装，后面的实义动词还原为原形：Never did he tell a lie.（不能说 Never told he a lie.）另外，only 修饰主语时不倒装：Only Tom knows the answer. not until 引导的时间状语从句放在句首时，从句本身不倒装，倒装的是主句。',
            examples: [
              { en: 'Never did he tell a lie.', zh: '他从不撒谎。' },
              { en: 'Only Tom knows the answer.', zh: '只有汤姆知道答案。（only 修饰主语，不倒装）' },
              { en: 'Not until he explained it again did I understand.', zh: '直到他又解释了一遍，我才明白。（主句倒装，从句不倒装）' },
              { en: 'By no means should we give up our dreams.', zh: '我们绝不应该放弃梦想。（情态动词 should 提到主语前）' },
            ],
          },
          {
            badge: '对比例句',
            title: '完全倒装与“刚……就……”',
            body: '完全倒装是把整个谓语放在主语前，常见于 here、there、up、down、in、out、away 等副词或表示地点、方位的介词短语置于句首，且主语是名词时（主语是代词则不倒装）。hardly/scarcely...when... 与 no sooner...than... 表示“一……就……”，主句用过去完成时且倒装，从句用一般过去时。',
            examples: [
              { en: 'Out rushed the children when the bell rang.', zh: '铃声一响，孩子们就冲了出去。（主语是名词，完全倒装）' },
              { en: 'Out they rushed when the bell rang.', zh: '铃声一响，他们就冲了出去。（主语是代词，不倒装）' },
              { en: 'On the top of the hill stands an old temple.', zh: '山顶上矗立着一座古庙。（地点状语置于句首，完全倒装）' },
              { en: 'Hardly had we sat down when the bell rang.', zh: '我们刚坐下，铃就响了。' },
              { en: 'No sooner had he arrived home than it began to rain.', zh: '他刚到家就开始下雨了。' },
            ],
          },
          {
            badge: '高考链接',
            title: '强调句：去掉框架，句子照样完整',
            body: '强调句的基本结构：It is/was + 被强调部分 + that/who + 其余部分。判断方法：去掉 It is/was 和 that/who，剩下的词仍能组成一个完整的句子，就是强调句；否则可能是定语从句或主语从句。被强调部分指人时可用 who，其余用 that；强调时间、地点状语时仍然用 that，不用 when/where。强调谓语动词用 do/does/did。',
            examples: [
              { en: 'It was my English teacher who encouraged me to keep a diary.', zh: '正是我的英语老师鼓励我坚持写日记的。' },
              { en: 'It was in the library that I met my old friend.', zh: '我是在图书馆遇到我的老朋友的。（强调地点状语，用 that）' },
              { en: 'It was not until midnight that he finished his report.', zh: '直到半夜他才完成报告。' },
              { en: 'I do hope you can come to my birthday party.', zh: '我真心希望你能来参加我的生日聚会。（do 强调谓语）' },
            ],
          },
        ],
        exerciseIds: [
          'q-inversion-seldom',
          'q-inversion-only-when',
          'q-emphasis-until',
          'q-inversion-translate-until',
        ],
      },
      {
        id: 'lesson-subjunctive',
        title: '虚拟语气：说“没发生”的事，动词退一步',
        hook: '与事实相反的事，英语会让时态“退一步”。读懂了这一步，虚拟语气就不再是死记硬背。',
        objective: '掌握 if 虚拟条件句的三种时间、should 型虚拟语气，以及 wish、as if、would rather、without/but for 等常见虚拟结构。',
        minutes: 10,
        cards: [
          {
            badge: '核心规则',
            title: 'if 虚拟条件句的三种“时间”',
            body: '虚拟语气表示与事实相反或不可能实现的假设。if 条件句分三种时间：① 与现在相反：从句用一般过去时（be 动词用 were），主句用 would/could/might + 动词原形；② 与过去相反：从句用 had done，主句用 would/could/might + have done；③ 与将来相反或可能性极小：从句用 were to do / should do / 一般过去时，主句用 would/could/might + 动词原形。',
            examples: [
              { en: 'If I were you, I would accept the invitation.', zh: '如果我是你，我会接受这个邀请。（与现在相反）' },
              { en: 'If you had listened to the teacher carefully, you would not have made that mistake.', zh: '要是你当时认真听了老师的话，就不会犯那个错误了。（与过去相反）' },
              { en: 'If it should rain tomorrow, the sports meeting would be put off.', zh: '万一明天下雨，运动会就会推迟。（与将来相反）' },
            ],
          },
          {
            badge: '易错点',
            title: '错综时间、倒装与含蓄条件',
            body: '① 错综时间条件句：从句和主句的时间不一致时，各看各的时间状语。② 省略 if 的倒装：从句中有 were、had、should 时，可把它们提到主语前并省略 if：Were I you...；Had he seen you...；Should it rain...。③ 含蓄条件：without、but for、otherwise、or 等可代替 if 从句。',
            examples: [
              { en: 'If I had been born ten years earlier, I would be a doctor now.', zh: '如果我早出生十年，我现在就是一名医生了。（从句与过去相反，主句与现在相反）' },
              { en: 'Were I in your position, I would think twice.', zh: '如果我处在你的位置，我会三思。' },
              { en: 'Had it not been for your help, we would have failed.', zh: '要不是你的帮助，我们就失败了。' },
              { en: 'Without your timely help, we couldn\'t have finished the work on time.', zh: '没有你及时的帮助，我们不可能按时完成工作。' },
            ],
          },
          {
            badge: '用法拓展',
            title: 'should 型虚拟：一坚持、二命令、三建议、四要求',
            body: 'insist（坚持要求）、order/command（命令）、suggest/advise/propose/recommend（建议）、demand/require/request/ask（要求）等动词后的 that 宾语从句，谓语用“(should) + 动词原形”，should 可以省略。它们的名词形式 suggestion、advice、order、request 后接表语从句或同位语从句时同样如此；It is necessary/important/essential that... 也用 (should) do。注意：insist 表示“坚持说”、suggest 表示“表明”时，从句用陈述语气。',
            examples: [
              { en: 'The teacher demanded that all the students (should) hand in their essays on Friday.', zh: '老师要求所有学生周五交作文。' },
              { en: 'His pale face suggested that he was ill.', zh: '他苍白的脸色表明他生病了。（suggest 意为“表明”，不用虚拟语气）' },
              { en: 'The doctor suggested that he (should) rest for a few days.', zh: '医生建议他休息几天。' },
              { en: 'It is necessary that we (should) take action right now.', zh: '我们有必要立即采取行动。' },
            ],
          },
          {
            badge: '记忆口诀',
            title: 'wish、as if 与 would rather 的“退一步”',
            body: '① wish 后的宾语从句：与现在相反用过去时（be 用 were）；与过去相反用 had done；与将来相反用 would/could + 动词原形。② as if / as though 引导的从句表示与事实相反时，同样“退一步”。③ would rather + 从句：与现在或将来相反用过去时，与过去相反用过去完成时。④ It is (high) time that + 主语 + 过去时 / should do。',
            examples: [
              { en: 'I wish I had taken your advice yesterday.', zh: '我真希望昨天听了你的建议。（与过去相反 → had done）' },
              { en: 'How I wish I were a bird!', zh: '我多么希望自己是一只鸟啊！（与现在相反 → were）' },
              { en: 'He talks as if he had been to the moon.', zh: '他说起话来就好像去过月球似的。（与过去相反 → had done）' },
              { en: 'It is high time that we took action to protect the environment.', zh: '是我们采取行动保护环境的时候了。' },
            ],
          },
        ],
        exerciseIds: ['q-subj-were', 'q-subj-arrive', 'q-subj-insist', 'q-subj-wish'],
      },
    ],
  },
]
