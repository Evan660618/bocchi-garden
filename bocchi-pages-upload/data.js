const GardenData = (() => {
  const tracks = {
    folk:  { name: '温暖民谣日常', label: '民谣', boost: .2, mood: -4, tint: '#f1d57a', wash: '#f3ebcf', ink: '#82633b', description: '轻柔的分解和弦，容易长出温暖的田园变异。' },
    blues: { name: '阴角自闭蓝调', label: '蓝调', boost: 0, mood: 2, tint: '#a0bde3', wash: '#e7e8f3', ink: '#5c6288', description: '适合独处的小调。妄想值每秒增加 2%，催生蓝调变异。' },
    rock:  { name: '失真吉他英雄', label: '摇滚', boost: .35, mood: -28, tint: '#f1a28c', wash: '#f6e4da', ink: '#8d523d', description: '清脆的扫弦让剪影散去，也给作物添一点舞台光。' },
    void:  { name: '虚无低语（404）', label: '午夜怪谈', boost: .15, mood: 1, tint: '#c9bce9', wash: '#ece4f3', ink: '#66527d', description: '仿佛有人在和声。蓝莓到曼德拉草有机会长成午夜限定形态。' }
  };
  const vinyl = {
    'vinyl-rain': { title: '雨夜下北泽 Lo-Fi', scene: '二手黑胶', price: 160 },
    'vinyl-pines': { title: '松针木吉他变奏', scene: '二手黑胶', price: 190 },
    'vinyl-stars': { title: '星夜慢板合奏', scene: '二手黑胶', price: 230 }
  };
  const soundtracks = {
    folk: { title: '露台的第一阵风', scene: '晨光' },
    sunlit: { title: '阳光落在叶子上', scene: '晴日午后' },
    rainfall: { title: '屋檐的雨拍', scene: '细雨' },
    evening: { title: '晚风绕过篱笆', scene: '暖黄昏' },
    starlight: { title: '池塘收起星光', scene: '星夜' },
    'trail-pines': { title: '松针上的午后', scene: '桥边唱片铺' },
    'trail-rain': { title: '落雨前的空拍', scene: '桥边唱片铺' },
    ...vinyl
  };

  const cropRows = [
    ['tomato','小番茄',20,0,9,'#d87563','#f6b77e',['普通小番茄','暖阳蜜糖番茄','缩壳害羞番茄','失真爆裂番茄'],['第一颗种子。阳台上的花盆大概也种得活。','切开有一点像晒过太阳的糖。','我靠近的时候，它也往叶子里缩了一下。','它红得像音箱上亮起的小灯。']],
    ['radish','小白萝卜',30,8,20,'#f1e4d2','#e7a5ac',['普通小白萝卜','清风白玉萝卜','发卡粉头萝卜','双颈贝斯萝卜'],['拔出来的时候带了两片小叶子。','洗一洗，亮得像窗上的雨滴。','顶部的红晕像我忘记摘掉的发卡。','萝卜长了两条腿。凉说这是派对上最好的贝斯。']],
    ['strawberry','奶油草莓',45,18,35,'#d86175','#f6b5a8',['普通奶油草莓','蜂蜜果酱草莓','纸箱躲猫猫草莓','霓虹星光草莓'],['放在奶油上，刚好可以当点心。','还没有熬成酱，已经有蜂蜜味了。','翻开叶子才发现它。好像我从纸箱里往外看。','灯暗下来，它身上的籽像一排小灯泡。']],
    ['potato','小土豆',60,30,52,'#bc8b59','#e9bd85',['普通小土豆','松软云朵土豆','深埋土底社恐土豆','重金属音箱方土豆'],['泥土里睡着的圆脑袋。','烤好以后，中间那一口像白云。','埋得比别人深好几寸。看来有同感。','四四方方，侧面还有两个像旋钮的小点。']],
    ['sunflower','向日葵',80,50,82,'#e5b953','#f4d579',['普通向日葵','虹色午后向日葵','背光低头向日葵','吉他英雄金色太阳花'],['下午它朝着最亮的那一面。','每片花瓣都像一片稍微不同的阳光。','朝反方向开花，也能开得很好。','它的花盘能装下整座舞台的光。']],
    ['blueberry','田园蓝莓',40,22,41,'#7586b5','#a4afd3',['普通蓝莓','晨露蓝莓','泪滴蓝莓','电音霓虹蓝莓','凝视之瞳蓝莓'],['指尖会留下一点薄薄的蓝。','天亮时，每颗都托着一滴小露珠。','尝了一颗，居然没有想象中那么酸。','振动的弦在果皮上反出电蓝色。','每颗浆果表面都有淡银色反光，总觉得它们正一齐盯着我的拨片看……'],140],
    ['pumpkin','小南瓜',70,42,72,'#d99c63','#edbc76',['普通南瓜','蜂蜜烤南瓜','躲猫猫空壳南瓜','贝斯共鸣箱南瓜','无声微笑南瓜'],['抱起来比看上去要重。','掰开就能闻到烤饼干的香气。','轻敲是空的。里面大概能住下一颗很小的土豆。','敲两下会响很久，凉听了很满意。','没刻过脸，但天黑后表皮纹路总会自然弯出一个礼貌又僵硬的弧度。'],220],
    ['mushroom','林间蘑菇',55,35,62,'#ddd0b7','#e5bd9d',['普通白蘑菇','暖光伞菇','角落发霉波奇菇','摇滚荧光蘑菇','低语回声菇'],['下过雨的松土里总能找到一朵。','小伞的位置刚好够一只蚂蚁避雨。','躲过正午阳光，在角落开得很认真。','红色的褶里透出手电筒似的亮光。','凑近听能听到昨晚没弹完的错音……可昨晚我明明没出门啊。'],195],
    ['rose','田园玫瑰',90,65,103,'#d789a5','#fac5cb',['普通粉玫瑰','晨光蜜桃玫瑰','枯萎自闭玫瑰','猩红主唱玫瑰','404 错位黑玫瑰'],['剪下来插进玻璃瓶，桌面一下就亮了。','风过的时候有半颗水蜜桃的香气。','它自己把花瓣拢起来了。也许今天想休息。','花开的时候，所有枝叶都像在等第一句歌词。','花瓣边缘偶尔像信号不良一样微微错开，却是整座院子里最安静的一朵花。'],310],
    ['mandrake','神秘曼德拉草',110,90,150,'#bd9c7a','#d4acac',['普通嫩曼德拉','微笑安眠曼德拉','捂脸尖叫社恐草','重金属嘶吼主唱草','影子替身曼德拉'],['两个根须长得像一双踩过湿土的小脚。','睡得很香，把它轻轻放回花盆吧。','它的手捂着脸，脚趾却在打拍子。','发不出声音，不过这气势已经到了安可。','拔出来的时候，它头上居然别着一对一模一样的蓝黄小方块……'],420]
  ];

  const forms = ['normal','folk','blues','rock','void'];
  const formColors = {
    folk: ['#e7aa68','#ffe0a5'], blues: ['#a899c2','#edb4d3'],
    rock: ['#db6f83','#ffd077'], void: ['#685c83','#c3b9dc']
  };
  const crops = cropRows.map(([id, name, seconds, cost, price, color, accent, names, notes, voidPrice]) => ({
    id, name, seconds, cost, unlock: id === 'mandrake' ? 12 : 0,
    variants: Object.fromEntries(names.map((variantName, i) => {
      const form = forms[i];
      const [fill, highlight] = formColors[form] || [color, accent];
      return [form, { id: `${id}:${form}`, crop: id, form, art: id, name: variantName,
        price: form === 'void' ? voidPrice : Math.round(price * [1, 1.65, 1.85, 2.1][i]),
        color: fill, accent: highlight, note: notes[i], seconds }];
    }))
  }));
  const variants = crops.flatMap(crop => Object.values(crop.variants));
  const cropById = Object.fromEntries(crops.map(crop => [crop.id, crop]));
  const variantById = Object.fromEntries(variants.map(variant => [variant.id, variant]));

  const recipes = [
    { id: 'pie', name: '完熟芒果盒草莓派', cost: { strawberry: 2, tomato: 1 }, worth: 145, gift: 'nijika', icon: 'flower',
      giftLine: '「脆皮烤得刚刚好！下次排练我带茶来。」虹夏笑着把回礼放在桌上。',
      meal: { duration: 1.88, taste: .40, still: .64, verb: '吃', seconds: 45, mood: 30, growth: .20, color: '#dd8d9c', text: '妄想值降低 30 点，45 秒内作物生长速度 +20%。' } },
    { id: 'soup', name: '凉的特调草味浓汤', cost: { radish: 2, potato: 1 }, worth: 160, gift: 'ryo', icon: 'kettle',
      giftLine: '「原来草的味道也能这么讲究。」凉喝完最后一口，递来一颗珍藏的种子。',
      meal: { duration: 2.18, taste: .52, still: .66, verb: '喝', seconds: 30, water: true, growth: .15, color: '#91b18d', text: '浇润全部成长中的干地，30 秒内作物生长速度 +15%。' } },
    { id: 'jam', name: '喜多网红星光果酱', cost: { blueberry: 2, strawberry: 1 }, worth: 190, gift: 'kita', icon: 'sun',
      giftLine: '「颜色和晚霞一样！我想让全院一起拍照。」晒着暖光的作物会快快长大。',
      meal: { duration: 1.94, taste: .49, still: .60, verb: '吃', seconds: 45, mutation: .15, color: '#b295ce', text: '45 秒内作物变异率 +15 个百分点。' } },
    { id: 'roast', name: '失真摇滚能量烤南瓜', cost: { pumpkin: 2, sunflower: 1 }, worth: 280, icon: 'guitar',
      meal: { duration: 1.83, taste: .35, still: .58, verb: '吃', seconds: 60, rock: .25, color: '#e3ac66', text: '60 秒内摇滚作物变异率 +25 个百分点。' } },
    { id: 'tea', name: '午夜低语安神花茶', cost: { mushroom: 1, rose: 1, midnight: 1 }, worth: 520, icon: 'moon',
      meal: { duration: 2.45, taste: .43, still: .51, verb: '喝', seconds: 30, soothe: true, color: '#96bfc4', text: '驱散异象，妄想值归零并平静 30 秒，首次饮用解锁午夜手账。' } }
  ];
  const recipeById = Object.fromEntries(recipes.map(recipe => [recipe.id, recipe]));
  const companionSprite = {
    src: typeof GardenCompanionImageSource === 'string' ? GardenCompanionImageSource : 'companions.webp',
    columns: ['nijika', 'ryo', 'kita'], width: 288, height: 424, baseline: 419
  };
  const companionWalkSprite = {
    src: typeof GardenCompanionWalkImageSource === 'string' ? GardenCompanionWalkImageSource : 'companions-walk.webp',
    rows: ['nijika', 'ryo', 'kita'], width: 320, height: 440, baseline: 424, frames: 4
  };

  const decor = [
    { id: 'rug', name: '织花练琴地毯', place: '练琴露台', price: 70, icon: 'flower' },
    { id: 'amp', name: '苔绿吉他音箱', place: '露台音箱角 · 点击音箱试音', price: 95, icon: 'guitar' },
    { id: 'box', name: '完熟芒果纸箱窝', place: '小屋屋檐下', price: 60, icon: 'box' },
    { id: 'fence', name: '奶油白田埂围栏', place: '木框农田', price: 120, icon: 'fence' },
    { id: 'lights', name: '琥珀串灯', place: '田边灯柱 · 点击灯柱切换模式', price: 115, icon: 'lamp' },
    { id: 'tea', name: '午后藤椅茶角', place: '池塘边 · 点击茶角坐一会儿', price: 140, icon: 'kettle' },
    { id: 'chime', name: '铃兰风铃花盆', place: '小屋墙边 · 点击摇响风铃', price: 85, icon: 'breeze' },
    { id: 'tree', name: '杏粉花树', place: '远景草坡', price: 180, icon: 'tree' },
    { id: 'sakura-pinwheel', name: '樱花风车', place: '露台旁 · 点一下转动花瓣', price: 66,
      icon: 'flower', season: 'spring', point: [458,386], cue: 'yard-pinwheel', line: '樱花风车转起来，捎走了一小片春风。' },
    { id: 'sweet-potato-stove', name: '秋日烤红薯小炉', place: '池塘北岸 · 点一下拨旺炭火', price: 92,
      icon: 'kettle', season: 'autumn', point: [1068,473], cue: 'yard-stove', line: '炉里噼啪一响，飘来一阵烤红薯的甜香。' },
    { id: 'mini-snowman', name: '冬日迷你雪人', place: '田边草地 · 点一下轻晃围巾', price: 75,
      icon: 'snow', season: 'winter', point: [833,609], cue: 'yard-snowman', line: '小雪人的围巾晃了晃，抖下几粒亮晶晶的雪。' },
    { id: 'drum-rack', name: '迷你架子鼓花架', place: '练琴露台旁 · 点击敲个小节拍', icon: 'flower', reward: true, unlock: '完成 3 次委托解锁' },
    { id: 'starlit-chime', name: '星夜拨片风铃', place: '小屋门廊 · 摆放后冷雾减淡，午夜怪谈变异概率 +8 个百分点',
      icon: 'moon', reward: true, unlock: '完成凌晨安可解锁', midnightBonus: .08 }
  ];
  const yardLightModes = { auto: '自动随夜色点亮', on: '常亮暖光', off: '关闭' };

  const practiceOrders = [
    { id: 'tomatoes', stock: 'tomato:normal', amount: 2, coins: 55, seed: 'pumpkin' },
    { id: 'folk', track: 'folk', seconds: 8, coins: 45, seed: 'mushroom' },
    { id: 'pie', recipe: 'pie', amount: 1, coins: 185, seed: 'mandrake' },
    { id: 'strawberry', stock: 'strawberry:folk', amount: 1, coins: 80, seed: 'rose' },
    { id: 'blues', track: 'blues', seconds: 10, coins: 55, seed: 'rose' },
    { id: 'sunflower', stock: 'sunflower:normal', amount: 1, coins: 105, seed: 'mandrake' },
    { id: 'rock', track: 'rock', seconds: 9, coins: 60, seed: 'pumpkin' }
  ];
  const seedShelf = {
    seconds: 300,
    midnightChance: .78,
    rows: [
      [{ seed: 'blueberry', amount: 3, coins: 54 }, { seed: 'mushroom', amount: 2, coins: 56 }, { seed: 'pumpkin', amount: 2, coins: 66 }],
      [{ seed: 'rose', amount: 2, coins: 100 }, { seed: 'mandrake', amount: 1, coins: 75 }, { seed: 'rose', amount: 3, coins: 150 }],
      [
        { seed: 'blueberry', amount: 1, coins: 88, midnight: true },
        { seed: 'mushroom', amount: 1, coins: 96, midnight: true },
        { seed: 'mandrake', amount: 1, coins: 130, midnight: true }
      ]
    ]
  };
  const postcardLines = [
    '波奇 · 这次看镜头，好像没有那么难。',
    '喜多 · 等花换个颜色，我们再来一趟。',
    '波奇 · 风把刚才没说完的话，吹到了花架上。',
    '喜多 · 这一张就留给今天的风吧。'
  ];

  const journal = [
    ['begin','我在这里开了一扇门','铃声太轻，应该没有人听见。但风从门缝进来了。今天先在田里种下一颗种子。'],
    ['first','第一篮小番茄','把果实装进篮子里，忽然觉得自己好像真的照顾好了什么。'],
    ['folk','把阳光留到明天','在露台弹了一个和弦。等太阳移到屋后，土里居然还留着一点甜。'],
    ['blues','和缩成一团的朋友','和叶子底下的小东西待在一起，想说的话就不必赶着说完。'],
    ['rock','木露台上的安可','对着三行田埂扫弦，回声听起来像很远的观众在鼓掌。'],
    ['expand','画出更宽的边框','把木板往外挪了一点。以前误以为自己面前只有三条路。'],
    ['rain','屋檐的节拍器','下雨就搬到屋檐下。雨水会帮我浇地，我只要记住唱到第几小节。'],
    ['box','纸箱的一角天空','在箱子里看出去，恰好只能看见一朵云。一朵就够了。'],
    ['friends','今天有人在小径上','有人顺路来打招呼。等她回去，脚印之间有几朵特别活泼的小花。'],
    ['applause','隔着纸箱的掌声','那个人把种子放下时，手在栅栏上轻轻拍了两下。像是想说刚才那一段很好。'],
    ['echo','另一个我也在练习','纸箱里的我把指法弹错了一次。我们一起从同一小节重新开始。'],
    ['tea','留一杯给影子','夜里有两个人的杯印。早上看见其中一个被细心擦掉了，杯子还是温的。'],
    ['ensemble','四个人的庭院安可','虹夏数到四，凉先拨了一个低音，喜多在下一拍接上。我本来只敢盯着琴弦，抬头时，看见大家和摇晃的菜叶都在同一个拍子里。下次也可以在这里排练吧。'],
    ['trail-practice','风替我们数了四拍','虹夏说，要是跟丢了节拍，就等下一阵风。铜铃响起来的时候，我刚好接上了一个和弦。'],
    ['trail-records','溪声留在唱片里','凉让我先别放下唱针。那几秒里，我才发现隔着木板也能听见溪水。'],
    ['trail-flowers','花影里的两个人','喜多按下快门的时候，我在看花。她说，等下次花换了颜色，我们再来拍一张。'],
    ['trail-rhythm','第四拍也接住了','虹夏敲一下，我就跟一下。偶尔漏一拍，她就把下一拍留得更清楚。原来跟别人一起练习，可以这么慢。'],
    ['trail-tea','把水汽捧在手心','喜多在茶里放了一片花瓣。捧着茶杯坐了一会儿，才发现手指已经放松了。'],
    ['midnight-drum','四拍的约定','空鼓位轻轻数到四。我低着头接上吉他。最后一拍，它也留了白。下回如果还是说不出口，就用这四拍打招呼吧。'],
    ['midnight-teacup','对面的空位','我捧着茶，等对面那杯也凉下来。杯底压着一张纸，上面写着「可以坐一会儿吗？」我把纸翻过来，写了一个小小的「嗯」。'],
    ['midnight-record','B面第零首','唱针慢慢退回开头，放出我上次过桥时哼的两小节。有人用指尖轻轻打着拍子，直到我自己也忘了唱过什么。'],
    ['midnight-encore','致同样躲在角落里的你','草叶间的眼睛眨了一下，栅栏那边轻轻拍了两下手。你们可以留在原来的地方听。我也会待在这里，把最后一拍留给你们。'],
    ['shooting-star','给星星的悄悄话','流星划过去时，我小声许愿：下次弹错音，也能笑一下再接着弹。星星没有回答，只把一点亮光留在了弦上。'],
    ['jimihen','尾巴摇出的节拍','吉米亨把脑袋搁在我的手心，尾巴轻轻拍了三下草地。我也跟着数了三拍。第四拍留给它打个盹吧。']
  ];

  const anomalies = {
    practice: {
      point: [-982,330], journal: 'midnight-drum', title: '无人的轻敲军鼓',
      description: '空鼓位浮着一点浅蓝。鼓面轻轻动了四下，第四下比前三下慢，像是在等另一个人跟上来。',
      choices: ['用吉他接上这段节拍','悄悄退回小桥'], cue: 'midnight-drum', coins: 90,
      reply: '我低着头弹完四拍。鼓面静下来，木凳上留着 90 花币。',
      retreat: '先退回小桥吧。等溪水把心跳盖过去，我再想想要不要回去。妄想值 +10 个百分点。'
    },
    flowers: {
      point: [449,946], journal: 'midnight-teacup', title: '多出的一只温热茶杯',
      description: '茶桌对面多了一只温热的瓷杯，杯沿拢着淡蓝水汽。那边的椅子往后挪了一点，正好够一个人坐下。',
      choices: ['坐下陪它喝完这杯茶','轻手收起茶杯'], cue: 'midnight-tea', seed: 'mushroom', midnight: true,
      reply: '风过时，两只杯沿轻轻碰了一下。杯碟里留着 1 颗午夜倾向林间蘑菇神秘种子。',
      retreat: '把杯子收到托盘上，手心里还有一点暖。妄想值已归零。'
    },
    records: {
      point: [2117,307], journal: 'midnight-record', title: '午夜倒放的试听机',
      description: '橱窗里亮着一点冷蓝。唱盘缓缓倒转，几个断开的音符从玻璃后传来，听着有点熟悉。',
      choices: ['贴近橱窗听完','关掉试听开关'], cue: 'midnight-record', seed: 'mandrake',
      reply: '原来是我在桥上哼过的那两小节。试听机旁留着 1 颗高阶曼德拉草神秘种子。',
      retreat: '唱针抬起来，远处又只剩溪声。妄想值已归零。'
    }
  };
  const midnightEncore = {
    title: '凌晨两点的秘密安可', journal: 'midnight-encore', decor: 'starlit-chime', duration: 15,
    description: '波奇把三页手账摊在院子里，照着那四拍拨响吉他。草丛里的眼睛眨了一下，栅栏外看不清脸的听众往后让了半步，慢半拍的影子也轻轻挥了手。原来他们是下北泽深夜里的同类，也紧张得只敢躲在角落里听歌。今晚大家都可以待在自己舒服的地方。',
    choice: '弹响属于角落的安可'
  };

  const visit = {
    entrance: [1316,648], welcome: [705,626], porch: [1083,402], arrivalSeconds: 4.4, departureSeconds: 4.5,
    duration: 45, invitationGap: 54,
    timing(visitor,time) {
      const age=time-visitor.start-(visitor.walkPause || 0), remaining=visitor.leaves-time;
      const departure=Math.min(this.departureSeconds,Math.max(2,(age+remaining)*.12));
      return {age,remaining,departure};
    }
  };
  const visitors = {
    nijika: {
      name: '虹夏', full: '伊地知虹夏', gesture: '看虹夏招手', reaction: '虹夏笑着挥了挥手。',
      hair: '#f5d480', shadow: '#d5a45e', shine: '#fff2bf', outline: '#594454',
      outfit: '#e8c977', iris: '#ce7859', eyeDeep: '#7d4149', eyeLight: '#f3b281',
      bow: '#bd796b', paper: '#f9edcf', ink: '#775932',
      day: '波奇酱！院子打理得真干净呀。排练前先帮你浇浇水，种子也带来了！',
      night: '波奇酱，刚才栅栏外面是不是有人在听你弹琴？一转眼就不见了，大概是野猫吧！',
      stops: [[534,616],[364,561]],
      topics: [
        ['聊聊小苗','最小的那株也有自己的速度。我们给它留点阳光，明天再来看吧。'],
        ['聊聊排练','先从最熟的那四拍开始。你不必抬头，看我的鼓槌就好！'],
        ['听听雨滴的节拍','屋檐的雨滴总在抢拍呢。下回拿空花盆试试，说不定能给它找个伴！'],
        ['聊聊想办的演出','我想在院子里搭个小舞台，第一排就放三把椅子。','其实我也会怕冷场。你在台上弹第一声，我就知道可以数下一拍了。']
      ],
      together: { label:'一起打拍子', pose:'guitar', line:'虹夏轻敲四拍，波奇在下一拍接上了和弦。' }
    },
    ryo: {
      name: '凉', full: '山田凉', gesture: '听凉拨贝斯', reaction: '凉轻轻拨了两下贝斯。',
      hair: '#6689b2', shadow: '#4f6d97', shine: '#a5bfd7', outline: '#424151',
      outfit: '#99aabd', iris: '#b08a70', eyeDeep: '#655060', eyeLight: '#d6b094',
      paper: '#eaf0f5', ink: '#405c77',
      day: '这颗看起来很摇滚，我先替你品鉴了。这是欠条，拿去抵债吧。',
      empty: '没有熟的？没关系，草地上的午餐是免费的。',
      night: '午夜的杂草带一点铁锈和星光的味道。你的影子好像多弹了一个八度，挺酷的。',
      stops: [[851,611],[831,520]],
      topics: [
        ['聊聊贝斯','有时就弹一个音。剩下的地方留给别人，听起来反而更完整。'],
        ['聊聊田边的草','同一片草地，雨前和雨后的味道不一样。今天这批，我比较推荐闻。'],
        ['聊聊旧唱片','我喜欢唱完以后还在转的那几秒。听，唱针底下还有自己的节拍。'],
        ['聊聊给种子取名','这颗叫低音一号。其他的等发芽再说，免得记混。','那颗没起名的留给你。上次听你弹琴，我回去写了一段低音，下次接给你听。']
      ],
      together: { label:'一起试一段旋律', pose:'guitar', line:'凉拨低音，波奇轻轻弹出两个高音。最后一拍，她们一起留了白。' }
    },
    kita: {
      name: '喜多', full: '喜多郁代', gesture: '和喜多拍照', reaction: '喜多举起手机，拍下了这一刻。',
      hair: '#e47f88', shadow: '#bc6174', shine: '#f8bcb3', outline: '#5d414f',
      outfit: '#f5e8d5', iris: '#abac6a', eyeDeep: '#626449', eyeLight: '#d8d990',
      bow: '#ca7376', paper: '#f9e9e3', ink: '#874f52',
      day: '小一里！这片田园太出片了！来看镜头……诶，你怎么又钻进芒果箱了？！',
      night: '刚才的合影里有一团粉色的雾，一定是镜头起雾了对吧！',
      stops: [[901,622],[988,646]],
      topics: [
        ['聊聊照片','不用看镜头呀。上次你低头给番茄浇水的那张，我就很喜欢。'],
        ['聊聊唱歌','要是第一句有点紧张，我就站近一点。我们从你喜欢的那段开始。'],
        ['聊聊花朵的颜色','我想给花坛拍一整天。要选封面的话，小一里喜欢晨光还是黄昏？'],
        ['聊聊没发出去的照片','有一张只有我们在小径上的影子，我舍不得删。','那张我一直没发。想留给我们两个，等下一次拍到同一束光再一起看。']
      ],
      together: { label:'一起拍合照', pose:'wave', line:'喜多把手机举起来，波奇在快门响的那一刻小小地挥了手。' }
    }
  };

  const bondHearts = [3, 8, 16, 28, 44];
  const friendContext = {
    weather: {
      clear: { nijika:'阳光正好，找个亮一点的地方坐吧！', ryo:'今天连低音听起来都松快些。', kita:'今天的光好柔，叶子边缘都是亮的！' },
      rain: { nijika:'听，雨滴在打拍子。', ryo:'雨声刚好填进换弦的空拍。', kita:'鞋溅湿了也没关系，靠近一点躲雨吧。' },
      fog: { nijika:'雾厚的话，贴着小径走就好。', ryo:'雾把远处的声音都滤掉了，只剩低频。', kita:'看不清的话，我就在你旁边。' }
    },
    period: {
      morning:'早上的风还有点凉。', afternoon:'午后的叶影慢慢挪过来了。',
      dusk:'再坐一会儿就能看见灯亮起来。', night:'夜里说话轻一点，草丛里的声音就清楚了。'
    },
    uneasy: {
      nijika:'刚才吓到了吗？先跟着我数四拍，我等你。',
      ryo:'要是脑子里太吵，就先听这一声。别着急接上。',
      kita:'小一里，可以先不说话。我们慢慢吸气，再一起呼出去。'
    }
  };
  const shareReplies = {
    nijika: {
      pie:'好酥！这一口值得给你挥两下鼓槌！',
      soup:'凉平常吃的草，原来能熬得这么香呀！',
      jam:'亮闪闪的，像打到第一拍时亮起来的舞台灯！',
      roast:'咔嚓一声刚好赶上重拍！再嚼一下试试。',
      tea:'呼……肩膀一下松了。波奇酱，我们再坐一会儿吧。'
    },
    ryo: {
      pie:'酥皮很好。下次演出分我一块，可以记账。',
      soup:'前味青草，尾味还挺鲜。嗯，这次我推荐喝。',
      jam:'颜色像唱片的 B 面。味道比我预想的甜。',
      roast:'低频扎实，尾音是焦糖。值得再听一遍。',
      tea:'……嗯。这一拍留白吧。'
    },
    kita: {
      pie:'小一里，嘴角有一小粒草莓！给你纸巾。',
      soup:'呼，好烫……咦，咽下去以后还有点甜？',
      jam:'等等，先让我拍一张！真的有星星在勺子里耶。',
      roast:'好香！嚼着嚼着我就跟着打起拍子了。',
      tea:'呼……我们刚才是不是同时叹了口气？好舒服。'
    }
  };
  const gardenCompanionship = {
    nijika: { music:'这拍接得真好！', ripe:'这一株已经能收啦！', blues:'这片蓝叶子很适合慢半拍呢。', rock:'这株也在跟着重拍摇吧！' },
    ryo: { music:'嗯，这一拍我喜欢。', ripe:'成熟得很准时。可以尝一口吗？', blues:'蓝调的颜色。很耐听。', rock:'这株的低音应该很响。' },
    kita: { music:'小一里，再弹一遍这句！', ripe:'熟得刚刚好，我想拍一张！', blues:'蓝叶上的露珠像小灯呢。', rock:'这抹颜色也太有舞台感了！' }
  };

  const outings = {
    practice: {
      name:'风铃练习院', shortName:'练习院', friend:'nijika', icon:'breeze',
      destination:[-945,594], resident:[-904,557], landmark:[-421,552], mark:[-428,430],
      greeting:'波奇酱，这边！木地板会把鼓声送得很远。我们先在草地上找一个舒服的速度吧。',
      label:'敲响风铃', pose:'wave', cue:'trail-chime', color:'#f5d692',
      reply:'风铃在木架下轻响，虹夏在亭边给你比了个四拍。', journal:'trail-practice',
      feature:{kind:'rhythm',label:'四拍练习',icon:'music',point:[-1029,551],mark:[-1060,427],journal:'trail-rhythm'}
    },
    flowers: {
      name:'花坡茶庭', shortName:'茶庭', friend:'kita', icon:'flower',
      destination:[685,1036], resident:[843,1073], landmark:[1000,1071], mark:[1002,968],
      greeting:'小一里，这里的花下午会朝小路这边开。我给你留了一个靠花架的位置，慢慢走过来就好。',
      label:'在花架合照', pose:'wave', cue:'shutter', color:'#f8c2be',
      reply:'喜多在花架旁按下快门，两个影子留在落花中。', journal:'trail-flowers',
      feature:{kind:'tea',label:'喝茶歇脚',icon:'kettle',point:[368,1091],mark:[350,980],journal:'trail-tea'}
    },
    records: {
      name:'桥边唱片铺', shortName:'唱片铺', friend:'ryo', icon:'music',
      destination:[2007,582], resident:[1960,553], landmark:[2376,537], mark:[2370,436],
      greeting:'阿波奇，挑一张吧。左边那张适合晴天，右边那张适合雨天。听反了也无所谓。',
      label:'试听唱片', pose:'idle', color:'#abc9d3', journal:'trail-records',
      records:[
        ['松针上的午后','trail-record-a','唱片放出一段暖暖的低音，尾音融进了溪水。','trail-pines'],
        ['落雨前的空拍','trail-record-b','琴弦响过三拍，凉用指尖轻轻敲了第四拍。','trail-rain']
      ]
    }
  };
  const districtAt=(x,y)=>{
    if (x<-312) return 'practice';
    if (x>1600) return 'records';
    if (y>847 && x>190 && x<1220) return 'flowers';
    return 'yard';
  };
  const paths={
    practice:[[230,651],[-178,644],[-399,611],[-548,598],[-855,597]],
    records:[[1097,652],[1275,650],[1443,640],[1585,640],[1800,635],[2019,626]],
    flowers:[[578,646],[594,753],[606,893],[624,1021],[681,1057]]
  };
  const directionSigns=[
    {point:[194,647],area:'practice',arrow:'←'},
    {point:[1142,648],area:'records',arrow:'→'},
    {point:[587,693],area:'flowers',arrow:'↓'}
  ];
  // Earlier versions stored the same clearings as separate rectangles.
  const previousDistricts={
    practice:{origin:[1796,173],destination:[608,552]},
    flowers:{origin:[3032,192],destination:[650,522]},
    records:{origin:[4268,220],destination:[626,544]}
  };
  function migratePosition(map,x,y,layout) {
    if (layout===3) return [x,y];
    if (map==='trail') return paths.records[0];
    if (!Object.prototype.hasOwnProperty.call(previousDistricts,map)) return [x,y];
    const {origin,destination}=previousDistricts[map];
    const offsets=layout===2?origin:[0,0];
    return outings[map].destination.map((point,axis)=>point+([x,y][axis]-offsets[axis]-destination[axis])*.38);
  }

  const ensemble = {
    title: '结束乐队庭院合奏', encore: '庭院安可', journalId: 'ensemble',
    duration: 45, cooldown: 120, growthBoost: .60, mutationRate: .80,
    lead: { x: 224, y: 470, color: '#f1aaca' },
    players: [
      { id: 'nijika', x: 92, y: 514, color: '#f4d68c' },
      { id: 'ryo', x: 343, y: 523, color: '#a3c0e6' },
      { id: 'kita', x: 453, y: 459, color: '#eea095' }
    ]
  };

  const events = [
    { id: 'listener', name: '栅栏外的无脸听众', description: '薄雾中，木栅栏外静静站着一个看不清五官的剪影。它侧着头，似乎在听你刚刚拨响的那根弦。', choices: ['切摇滚弹吉他驱散', '缩进完熟芒果纸箱偷偷观察'] },
    { id: 'soil', name: '多出来的第 N+1 块暗土', description: '清点农田时，你发现木框角落外侧多了一块从未开垦过的湿润暗土。土壤泛着深紫色，像是埋着什么。', choices: ['用拨片轻轻挖开', '假装没看见，弹一段温暖民谣'] },
    { id: 'echo', name: '纸箱里的回声拨弦', description: '你明明站在露台上，屋檐下的空纸箱却传出了和你刚才一模一样的吉他泛音。它轻轻停下，好像在等人接着弹。', choices: ['对纸箱合奏一段', '立刻打开小院风灯'] }
  ];

  const periods = [
    { id: 'morning', name: '晨光', icon: 'sun' }, { id: 'afternoon', name: '午后', icon: 'sun' },
    { id: 'dusk', name: '暖黄昏', icon: 'sunset' }, { id: 'night', name: '静谧星夜', icon: 'moon' }
  ];
  const weathers = [
    { id: 'clear', name: '晴天微风', icon: 'breeze' }, { id: 'rain', name: '柔和细雨', icon: 'rain' },
    { id: 'fog', name: '静谧薄雾', icon: 'fog' }
  ];
  const seasons = [
    { id: 'spring', name: '春 · 樱风', icon: 'flower', light: '#f4a8bc' },
    { id: 'summer', name: '夏 · 萤夏', icon: 'sun', light: '#c6df9a' },
    { id: 'autumn', name: '秋 · 枫染', icon: 'leaf', light: '#edb677' },
    { id: 'winter', name: '冬 · 初雪', icon: 'snow', light: '#b4d4ee' }
  ];
  const seasonSeconds = 240; // Two complete in-game days.
  return { seasons, seasonSeconds, tracks, soundtracks, vinyl, practiceOrders, seedShelf, postcardLines, crops, variants, cropById, variantById, recipes, recipeById, companionSprite, companionWalkSprite, bondHearts, friendContext, shareReplies, gardenCompanionship, decor, yardLightModes, journal, visit, visitors, outings, districtAt, paths, directionSigns, migratePosition, ensemble, events, periods, weathers, anomalies, midnightEncore };
})();
