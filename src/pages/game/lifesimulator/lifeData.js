// 岛民人生重来模拟器 — 数据与事件系统

export const TALENT_POOL = [
  { id: 't_aurora', name: '极光之子', rarity: 'gold', desc: '全属性 +2，人生充满奇迹与好运', effect: { int: 2, con: 2, chr: 2, mn: 2 } },
  { id: 't_prodigy', name: '半导体神童', rarity: 'gold', desc: '智力 +5，对底层硬件有超强直觉', effect: { int: 5 } },
  { id: 't_koi', name: '锦鲤附体', rarity: 'purple', desc: '快乐 +5，遭遇危机时总能逢凶化吉', effect: { hap: 5 } },
  { id: 't_athlete', name: '体格强健', rarity: 'purple', desc: '体质 +5，基础寿命显著增加', effect: { con: 5 } },
  { id: 't_silver', name: '富埒陶白', rarity: 'purple', desc: '家境 +5，不用为零花钱发愁', effect: { mn: 5 } },
  { id: 't_idol', name: '天生丽质', rarity: 'purple', desc: '颜值 +5，人见人爱', effect: { chr: 5 } },
  { id: 't_cat', name: '猫语十级', rarity: 'blue', desc: '快乐 +3，容易触发海岛动物奇遇', effect: { hap: 3 } },
  { id: 't_book', name: '书香门第', rarity: 'blue', desc: '智力 +2，家境 +2', effect: { int: 2, mn: 2 } },
  { id: 't_night', name: '熬夜冠军', rarity: 'blue', desc: '体质 +2，通宵写代码不易掉血', effect: { con: 2 } },
  { id: 't_hacker', name: '极客血统', rarity: 'blue', desc: '智力 +3，代码有玄学护体', effect: { int: 3 } },
  { id: 't_nature', name: '海岛居民', rarity: 'blue', desc: '体质 +2，快乐 +2，热爱自然', effect: { con: 2, hap: 2 } },
  { id: 't_optimist', name: '乐天派', rarity: 'white', desc: '快乐 +2，永远心怀希望', effect: { hap: 2 } },
  { id: 't_curious', name: '好奇宝宝', rarity: 'white', desc: '智力 +1，颜值 +1', effect: { int: 1, chr: 1 } },
  { id: 't_runner', name: '晨跑爱好者', rarity: 'white', desc: '体质 +2', effect: { con: 2 } },
  { id: 't_frugal', name: '理财小能手', rarity: 'white', desc: '家境 +2', effect: { mn: 2 } },
  { id: 't_art', name: '手作大师', rarity: 'white', desc: '颜值 +1，快乐 +1', effect: { chr: 1, hap: 1 } },
];

export const DILEMMAS = [
  {
    id: 'd_age_7',
    age: 7,
    title: '小学科技节的秘密',
    story: '小学科技手工展上，老师发了电池、小灯泡和开关，同桌在画小花，你想怎么做？',
    choices: [
      {
        text: '自己摸索串并联电路，把灯泡点得最亮',
        tag: '点亮灯泡',
        flag: 'child_curiosity_circuit',
        statEffect: { int: 2, hap: 1 },
        feedback: '灯泡闪亮的那一刻，微弱的电流点燃了你心中对电子世界的好奇！'
      },
      {
        text: '帮全班同学折纸灯笼，装饰教室',
        tag: '热心折纸',
        flag: 'child_art_helper',
        statEffect: { chr: 2, hap: 2 },
        feedback: '你的手工精巧可爱，成了班级里最受欢迎的小小艺术家。'
      },
      {
        text: '溜出教室跑去后山抓甲虫和捡贝壳',
        tag: '自然探险',
        flag: 'child_nature_explorer',
        statEffect: { con: 2, hap: 1 },
        feedback: '在阳光和海风中奔跑，你的体质变得格外结实！'
      }
    ]
  },
  {
    id: 'd_age_14',
    age: 14,
    title: '少年时期的课外时光',
    story: '家里一台老式收音机坏了，沙沙作响。抽屉里还有一套崭新的积木和一张海滨足球赛门票：',
    choices: [
      {
        text: '拿起螺丝刀拆解收音机，用电烙铁排查虚焊',
        tag: '焊枪少年',
        flag: 'teen_hardware_tinker',
        statEffect: { int: 3, con: -1 },
        feedback: '虽然手指被烫了一个小泡，但收音机重新放出了悠扬的广播，你掌握了焊接技巧！'
      },
      {
        text: '翻开科幻小说，在笔记本上构思一座未来的自运转智能海岛',
        tag: '构想海岛',
        flag: 'teen_island_dream',
        statEffect: { int: 2, chr: 1, hap: 2 },
        feedback: '你画满了厚厚一本草图，梦想有朝一日亲手在海边搭建属于自己的天地。'
      },
      {
        text: '去球场参加青少年联赛，带领队伍拿下冠军',
        tag: '球场主力',
        flag: 'teen_sports_star',
        statEffect: { con: 3, chr: 2 },
        feedback: '欢呼声中你高举奖杯，体魄与自信心得到了空前的成长！'
      }
    ]
  },
  {
    id: 'd_age_18',
    age: 18,
    title: '高考志愿与人生的十字路口',
    story: '填报志愿的夜里，海风吹拂着窗台。决定人生发展方向的关键时刻到了：',
    choices: [
      {
        text: '报考电子工程与嵌入式系统（死磕芯片、MCU与指令集）',
        tag: '选择嵌入式',
        flag: 'major_embedded',
        statEffect: { int: 3, con: -1 },
        feedback: '你踏入了寄存器与中断向量表的世界，开启硬核工程师之路。'
      },
      {
        text: '报考应用数学与人工智能（推导矩阵、梯度与神经网络）',
        tag: '选择算法',
        flag: 'major_algorithm',
        statEffect: { int: 4, mn: 1 },
        feedback: '你沉浸在偏导、高维向量与微积分之美中，向AI算法发起冲锋。'
      },
      {
        text: '报考海洋生态与数码交互艺术（做自给自足的海岛创客）',
        tag: '选择海岛艺术',
        flag: 'major_island_art',
        statEffect: { chr: 3, hap: 3 },
        feedback: '你选择了自由与自然，带着画板与电脑走向更宽广的海岸线。'
      }
    ]
  },
  {
    id: 'd_age_23',
    age: 23,
    title: '初入职场与生活抉择',
    story: '毕业之后，你站在人生的第一道现实分水岭前：',
    choices: [
      {
        text: '加入高薪但封闭的科技巨头，专攻核心底层系统',
        tag: '大厂架构师',
        flag: 'career_big_tech',
        statEffect: { mn: 4, int: 2, hap: -2 },
        feedback: '薪资与平台飞跃，虽然加班增多，但你的工程视野大幅开阔。'
      },
      {
        text: '加入开源硬件与自研内核实验室，写自己热爱的自由代码',
        tag: '开源极客',
        flag: 'career_open_source',
        statEffect: { hap: 4, int: 3, mn: -1 },
        feedback: '你发布的开源项目在 GitHub 上斩获上千 Star，结识了全球顶级黑客！'
      },
      {
        text: '带着行囊回到海岛，开办临海创客工作室与技术客栈',
        tag: '海岛创客',
        flag: 'career_island_maker',
        statEffect: { hap: 5, con: 2, mn: 1 },
        feedback: '每天伴着海浪声敲代码，你的生活充满了悠然与惬意。'
      }
    ]
  },
  {
    id: 'd_age_30',
    age: 30,
    title: '三十而立的重大转折',
    story: '三十岁生日这一天，你收到了一份可能彻底改变未来的合作邀请：',
    choices: [
      {
        text: '与合伙人创立低功耗芯片公司，冲击行业硬科技制高点',
        tag: '硬核创业',
        flag: 'startup_chip',
        statEffect: { mn: 5, int: 3, con: -2 },
        feedback: '创业维艰但激情澎湃，你们团队研发的芯片开始送样流片！'
      },
      {
        text: '将积累的核心操作系统开源给全球航天与科研机构',
        tag: '赋能深空',
        flag: 'space_kernel_contributor',
        statEffect: { int: 5, hap: 4, chr: 2 },
        feedback: '你的操作系统被选为下一代微卫星的主控系统，代码飞向了宇宙！'
      },
      {
        text: '在海岛上买下一片土地，开始动工建设属于自己的知识小岛与科技博物馆',
        tag: '筑岛先锋',
        flag: 'island_builder',
        statEffect: { hap: 6, con: 3, mn: -2 },
        feedback: '一砖一瓦，你开始把十年的技术与好奇心种成真正的绿意小岛。'
      }
    ]
  },
  {
    id: 'd_age_45',
    age: 45,
    title: '中年时期的沉淀与传承',
    story: '人到中年，声名与财富都有了沉淀，你将精力投向哪里？',
    choices: [
      {
        text: '撰写出版《从零设计操作系统与芯片实践》，桃李满天下',
        tag: '著书立说',
        flag: 'master_author',
        statEffect: { int: 4, chr: 3, hap: 3 },
        feedback: '无数年轻学子在你的著作启蒙下走入嵌入式与系统架构领域。'
      },
      {
        text: '彻底退隐海岛，潜心研究自然算法、深海声呐与贝壳几何数学',
        tag: '海岛学者',
        flag: 'island_philosopher',
        statEffect: { hap: 5, con: 3, int: 2 },
        feedback: '在潮起潮落间，你领悟了算法与宇宙自然法则的深邃交融。'
      }
    ]
  }
];

export const RANDOM_EVENTS = [
  // 幼儿期
  { minAge: 1, maxAge: 3, text: '你在沙滩上爬来爬去，抓起一把沙子尝了尝，被妈妈抱回家洗澡。', effect: { con: 1 } },
  { minAge: 2, maxAge: 4, text: '你第一次完整拼好了一副小岛地图积木，大人直夸你聪明！', effect: { int: 1, hap: 1 } },
  { minAge: 3, maxAge: 5, text: '你在海边追逐一只小寄居蟹，笑得前仰后合。', effect: { hap: 2, con: 1 } },
  { minAge: 4, maxAge: 6, text: '幼儿园老师教数数，你一口气数到了一百零八，震惊全班。', effect: { int: 1 } },

  // 童年期 (受 7 岁事件影响)
  {
    minAge: 8, maxAge: 11,
    text: '班里玩具遥控车坏了，大家急得团团转，你找来发夹排查接触不良，居然修好了！',
    reqFlag: 'child_curiosity_circuit',
    effect: { int: 2, chr: 1 }
  },
  {
    minAge: 8, maxAge: 11,
    text: '你设计的多边形折纸小鸟在全校艺术节获了一等奖，同学们争相找你学折纸。',
    reqFlag: 'child_art_helper',
    effect: { chr: 2, hap: 1 }
  },
  {
    minAge: 8, maxAge: 11,
    text: '你在海边岩石缝里救下一只被渔网困住的海鸥，细心给它包扎并放飞大海。',
    reqFlag: 'child_nature_explorer',
    setFlag: 'seagull_friend',
    effect: { hap: 3, con: 1 }
  },

  // 少年期 (受 14 岁焊接/海岛/体育事件影响)
  {
    minAge: 15, maxAge: 17,
    text: '高中物理竞赛中，实验题需要现场搭接电桥电路，你手速飞快，斩获省一等奖！',
    reqFlag: 'teen_hardware_tinker',
    effect: { int: 3, mn: 1 }
  },
  {
    minAge: 15, maxAge: 17,
    text: '你在个人博客上连载科幻小说《漂流的低多边形小岛》，吸引了上万读者追更。',
    reqFlag: 'teen_island_dream',
    effect: { chr: 2, hap: 2 }
  },
  {
    minAge: 15, maxAge: 17,
    text: '由于青少年时救助海鸥的缘分，一群白鹭常常在你的窗外盘旋停留，心境澄澈。',
    reqFlag: 'seagull_friend',
    effect: { hap: 3 }
  },

  // 大学与青年期 (受 18 岁志愿影响)
  {
    minAge: 19, maxAge: 22,
    text: '在单片机实验室通宵调试 FreeRTOS，终于抓到了藏了三天的堆栈溢出 Bug，痛快！',
    reqFlag: 'major_embedded',
    effect: { int: 3, hap: 2, con: -1 }
  },
  {
    minAge: 19, maxAge: 22,
    text: '你推导的卡尔曼滤波数学优化算子发表在权威期刊，导师赞叹你的数学直觉。',
    reqFlag: 'major_algorithm',
    effect: { int: 4, mn: 1 }
  },
  {
    minAge: 19, maxAge: 22,
    text: '你用纯 CSS 和 WebGL 渲染的 Low Poly 交互式海滩在海外设计大赛拔得头筹！',
    reqFlag: 'major_island_art',
    effect: { chr: 3, hap: 3 }
  },

  // 职业与壮年期 (受 23/30 岁职业与创业影响)
  {
    minAge: 24, maxAge: 29,
    text: '你主导的超低功耗蓝牙协议栈上线，日活突破三千万，年终拿到了丰厚奖金！',
    reqFlag: 'career_big_tech',
    effect: { mn: 4, int: 2 }
  },
  {
    minAge: 25, maxAge: 29,
    text: '全球开源大会上你做了特邀主题演讲，分享自研实时操作系统，台下掌声雷动！',
    reqFlag: 'career_open_source',
    effect: { chr: 3, int: 3, hap: 3 }
  },
  {
    minAge: 25, maxAge: 29,
    text: '海岛创客工坊成为了无数数字游民的心灵驿站，大家围着营火畅聊代码与星空。',
    reqFlag: 'career_island_maker',
    effect: { hap: 4, con: 2 }
  },
  {
    minAge: 32, maxAge: 40,
    text: '公司研发的嵌入式 AI 边缘计算芯片正式量产，打破了国外巨头的长期垄断！',
    reqFlag: 'startup_chip',
    effect: { mn: 6, int: 3 }
  },
  {
    minAge: 32, maxAge: 40,
    text: '外太空深空探测器传回了首批火星土壤分析数据，主控屏幕上闪耀着你的内核版本号！',
    reqFlag: 'space_kernel_contributor',
    effect: { int: 5, hap: 5 }
  },
  {
    minAge: 32, maxAge: 44,
    text: '你的海岛正式对外开放，博物馆、工坊、小屋错落有致，成为了世界上最独特的知识之岛。',
    reqFlag: 'island_builder',
    effect: { hap: 6, chr: 3, con: 2 }
  },

  // 通用日常生活事件
  { minAge: 20, maxAge: 70, text: '清晨在海边慢跑，呼吸着湿润的海风，整个人的精神格外舒爽。', effect: { con: 1, hap: 1 } },
  { minAge: 22, maxAge: 60, text: '阅读了一本经典的哲学书籍，对人与代码的关系有了更深体悟。', effect: { int: 1, hap: 1 } },
  { minAge: 26, maxAge: 50, text: '遇到了一位志同道合的人生伴侣，你们一起在沙滩散步看落日。', effect: { hap: 3, chr: 1 } },
  { minAge: 30, maxAge: 75, text: '在集市淘到了一台复古示波器，擦干净放在工作台上格外吸睛。', effect: { hap: 2 } },
  { minAge: 50, maxAge: 85, text: '孙辈们围坐在你身边，听你讲当年在没有 AI 的时代怎么手写汇编代码。', effect: { hap: 3, chr: 1 } },
  { minAge: 65, maxAge: 95, text: '晨练打了一套太极拳，老朋友称赞你精神矍铄，鹤发童颜。', effect: { con: 2, hap: 1 } }
];
