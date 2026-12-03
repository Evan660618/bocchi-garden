class GardenSimulation {
  constructor(onChange, now = () => Date.now(), random = Math.random) {
    this.onChange = onChange;
    this.now = now;
    this.random = random;
    this.storageAvailable = true;
    this.pendingJournals = [];
    this.practiceRun = null;
    this.state = this.load();
  }

  newPlot(crop = null, growth = 0, wet = false) {
    return { crop, growth, wet, exposure: {}, form: growth === 1 ? 'normal' : null, lucky: false };
  }

  startState() {
    const plots = Array.from({ length: 9 }, () => this.newPlot());
    plots[0] = this.newPlot('tomato', 1, true);
    plots[2] = this.newPlot('radish', .53, true);
    plots[4] = this.newPlot('strawberry', .34, true);
    return {
      version: 1, last: this.now(), time: 0, coins: 120, size: 3, plots,
      selected: 'tomato', track: 'folk', soundtrack: 'auto', period: 'auto', weather: 'clear', muted: false,
      natureAudio: true, yardLights: 'auto', season: 'spring', seasonAuto: true, seasonSince: 0,
      mood: 0, seeds: { radish: 2, strawberry: 1 }, mystery: {}, storage: {}, crafts: {},
      craftStats: Object.fromEntries(GardenData.recipes.map(recipe => [recipe.id, { made: 0, gifted: 0 }])),
      guestbook: [], mealEffects: {}, bonds: { nijika: 0, ryo: 0, kita: 0 },
      ensemble: { unlocked: false, startedAt: 0, endsAt: 0, readyAt: 0, keepVoid: false },
      discovered: [], journal: ['begin'], owned: [], equipped: [],
      visitor: null, nextInvitation: 0, iou: null, event: null, nextVisit: this.between(60,120), nextEvent: this.between(90,150),
      sheltered: false, shyUntil: 0, lightUntil: 0, rockUntil: 0, clearUntil: 0,
      map: 'yard', worldLayout: 3, rhythmBest: 0, teaRestUntil: 0,
      practiceOrders: { active: GardenData.practiceOrders.slice(0,2).map(order=>order.id), next: 2, completed: 0 },
      vinylOwned: [], vinylTexture: true, shelfPurchases: { cycle: -1, slots: [] }, midnightSeeds: {},
      bocchi: { x: 242, y: 471, facing: 1, outfit: 'pink' },
      lastVisitor: null, lastEvent: null
    };
  }

  between(min, max) { return min + this.random() * (max - min); }
  choose(items) { return items[Math.floor(this.random() * items.length)]; }

  static isImportable(saved) {
    const D = GardenData;
    const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
    const count = value => Number.isSafeInteger(value) && value >= 0;
    const seconds = value => Number.isFinite(value) && value >= 0;
    const flag = value => typeof value === 'boolean';
    const text = value => typeof value === 'string';
    const ids = values => value => Array.isArray(value) && value.every(id => values.includes(id));
    const keyed = (keys, check) => value => record(value) &&
      Object.entries(value).every(([key, entry]) => keys.includes(key) && check(entry));
    if (!record(saved) || saved.version !== 1 || ![3,4,5].includes(saved.size) ||
        !count(saved.coins) || !seconds(saved.time) || !seconds(saved.last) ||
        !Array.isArray(saved.plots) || saved.plots.length !== saved.size ** 2) return false;

    const tracks = Object.keys(D.tracks), crops = Object.keys(D.cropById), variants = Object.keys(D.variantById);
    const visitors = Object.keys(D.visitors), recipes = Object.keys(D.recipeById), events = D.events.map(item => item.id);
    const plotIndex = value => count(value) && value < saved.plots.length;
    const optional = (object, rules) => Object.entries(rules).every(([key, check]) =>
      !Object.prototype.hasOwnProperty.call(object,key) || check(object[key]));
    const decor = ids(D.decor.map(item => item.id));
    const nullable = check => value => value === null || check(value);
    const oneOf = (...values) => value => values.includes(value);
    if (!saved.plots.every(plot => record(plot) && (plot.crop === null || crops.includes(plot.crop)) &&
        seconds(plot.growth) && plot.growth <= 1 && flag(plot.wet) &&
        keyed(tracks, seconds)(plot.exposure) &&
        (plot.form === null || (plot.crop !== null && Object.prototype.hasOwnProperty.call(D.cropById[plot.crop].variants, plot.form))) &&
        optional(plot, { lucky: flag, midnight: flag }))) return false;

    return optional(saved, {
      track: oneOf(...tracks), selected: oneOf(...crops), period: oneOf('auto', ...D.periods.map(item => item.id)),
      weather: oneOf(...D.weathers.map(item => item.id)), soundtrack: oneOf('auto', ...Object.keys(D.soundtracks)),
      mood: value => seconds(value) && value <= 100, muted: flag, sheltered: flag, vinylTexture: flag,
      season: oneOf(...D.seasons.map(item => item.id)), seasonAuto: flag, seasonSince: seconds,
      natureAudio: flag, yardLights: oneOf(...Object.keys(D.yardLightModes)),
      seeds: keyed(crops, count), mystery: keyed(crops, count), midnightSeeds: keyed(crops, count),
      storage: keyed(variants, count), crafts: keyed(recipes, count),
      discovered: ids(variants), journal: ids(D.journal.map(([id]) => id)), owned: decor, equipped: decor,
      map: oneOf('yard', 'trail', ...Object.keys(D.outings)), worldLayout: oneOf(1,2,3),
      nextInvitation: seconds, nextVisit: seconds, nextEvent: seconds, shyUntil: seconds,
      lightUntil: seconds, rockUntil: seconds, clearUntil: seconds, teaRestUntil: seconds, rhythmBest: oneOf(0,1,2,3,4),
      lastVisitor: nullable(oneOf(...visitors)), lastEvent: nullable(oneOf(...events)), event: nullable(oneOf(...events)),
      iou: nullable(value => record(value) && plotIndex(value.index) && seconds(value.at)),
      bocchi: value => record(value) && optional(value, {
        x: Number.isFinite, y: Number.isFinite, facing: oneOf(-1,1), outfit: oneOf('pink','maid','sailor','school')
      }),
      visitor: nullable(value => record(value) && visitors.includes(value.id) && seconds(value.start) &&
        seconds(value.leaves) && value.leaves >= value.start &&
        optional(value, { gifted: flag, spoken: flag, moved: seconds, walkPause: seconds, porch: flag, target: nullable(plotIndex), line: text })),
      guestbook: value => Array.isArray(value) && value.every(entry => record(entry) &&
        recipes.includes(entry.recipe) && D.recipeById[entry.recipe].gift === entry.visitor &&
        visitors.includes(entry.visitor) && text(entry.text) && seconds(entry.at) && entry.at <= 8.64e15),
      craftStats: keyed(recipes, value => record(value) && optional(value, { made: count, gifted: count })),
      bonds: keyed(visitors, value => count(value) && value <= 50),
      mealEffects: keyed(recipes, value => record(value) && seconds(value.startedAt) && seconds(value.endsAt)),
      ensemble: value => record(value) && optional(value, {
        unlocked: flag, keepVoid: flag, startedAt: seconds, endsAt: seconds, readyAt: seconds
      }),
      practiceOrders: value => record(value) && optional(value, {
        active: ids(D.practiceOrders.map(order => order.id)), next: count, completed: count
      }),
      vinylOwned: ids(Object.keys(D.vinyl)),
      shelfPurchases: value => record(value) && optional(value, {
        cycle: value => Number.isSafeInteger(value) && value >= -1,
        slots: value => Array.isArray(value) && value.every(oneOf(0,1,2))
      })
    });
  }

  load() {
    const fallback = this.startState();
    try {
      const saved = JSON.parse(localStorage.getItem(GardenSimulation.saveKey));
      if (!saved || saved.version !== 1 || ![3,4,5].includes(saved.size) || saved.plots?.length !== saved.size ** 2) return fallback;
      const state = { ...fallback, ...saved };
      if (!GardenData.seasons.some(item => item.id === state.season)) state.season = fallback.season;
      if (typeof state.seasonAuto !== 'boolean') state.seasonAuto = fallback.seasonAuto;
      if (!Number.isFinite(saved.seasonSince) || saved.seasonSince < 0 || saved.seasonSince > state.time ||
          !GardenData.seasons.some(item => item.id === saved.season)) state.seasonSince = state.time;
      if (typeof state.natureAudio !== 'boolean') state.natureAudio = fallback.natureAudio;
      if (!Object.keys(GardenData.yardLightModes).includes(state.yardLights)) state.yardLights = fallback.yardLights;
      const avatar={...fallback.bocchi,...state.bocchi};
      if (!Number.isFinite(avatar.x) || !Number.isFinite(avatar.y)) {
        avatar.x=fallback.bocchi.x; avatar.y=fallback.bocchi.y;
      } else [avatar.x,avatar.y]=GardenData.migratePosition(state.map,avatar.x,avatar.y,saved.worldLayout);
      state.worldLayout=3;
      state.bocchi=avatar;
      state.map=GardenData.districtAt(avatar.x,avatar.y);
      if (!Number.isInteger(state.rhythmBest) || state.rhythmBest<0 || state.rhythmBest>4) state.rhythmBest=0;
      if (!Number.isFinite(state.teaRestUntil) || state.teaRestUntil>this.now()+60000) state.teaRestUntil=0;
      this.state = state;
      this.loadOutingProgress(fallback);
      this.loadCraftProgress(saved, fallback.ensemble);
      if (state.journal.includes(GardenData.midnightEncore.journal)) this.unlockMidnightDecor();
      this.offline((this.now() - state.last) / 1000);
      return state;
    } catch {
      this.storageAvailable = false;
      return fallback;
    }
  }

  loadOutingProgress(defaults) {
    const s = this.state;
    const orders = GardenData.practiceOrders;
    const orderIds = new Set(orders.map(order => order.id));
    const saved = s.practiceOrders;
    const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
    const active = Array.isArray(saved?.active) ? [...new Set(saved.active.filter(id => orderIds.has(id)))] : [];
    s.practiceOrders = {
      active: active.length === 2 ? active : defaults.practiceOrders.active,
      next: count(saved?.next) % orders.length,
      completed: count(saved?.completed)
    };
    this.unlockPracticeDecor();
    s.vinylOwned = Array.isArray(s.vinylOwned)
      ? [...new Set(s.vinylOwned.filter(id => Object.prototype.hasOwnProperty.call(GardenData.vinyl, id)))] : [];
    s.vinylTexture = typeof s.vinylTexture === 'boolean' ? s.vinylTexture : true;
    if (!this.canUseSoundtrack(s.soundtrack)) s.soundtrack = 'auto';
    if (!Number.isSafeInteger(s.shelfPurchases?.cycle) || !Array.isArray(s.shelfPurchases.slots)) {
      s.shelfPurchases = defaults.shelfPurchases;
    } else {
      s.shelfPurchases.slots = s.shelfPurchases.slots.filter(slot => [0,1,2].includes(slot));
    }
    s.midnightSeeds = Object.fromEntries(GardenData.crops.filter(crop => crop.variants.void && count(s.midnightSeeds?.[crop.id]))
      .map(crop => [crop.id, s.midnightSeeds[crop.id]]));
  }

  loadCraftProgress(saved, defaultEnsemble) {
    const s = this.state;
    const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
    s.guestbook = Array.isArray(saved.guestbook) ? saved.guestbook.filter(entry =>
      entry && typeof entry.text === 'string' && Number.isFinite(entry.at) &&
      Math.abs(entry.at) <= 8.64e15 &&
      GardenData.recipes.some(recipe => recipe.id === entry.recipe && recipe.gift && recipe.gift === entry.visitor)
    ) : [];
    const letters = {};
    for (const entry of s.guestbook) letters[entry.recipe] = (letters[entry.recipe] || 0) + 1;
    s.craftStats = Object.fromEntries(GardenData.recipes.map(({ id }) => {
      const record = saved.craftStats?.[id];
      const gifted = Math.max(count(record?.gifted), letters[id] || 0);
      const made = Math.max(count(record?.made), count(s.crafts[id]) + gifted);
      return [id, { made, gifted }];
    }));
    s.ensemble = { ...defaultEnsemble, ...saved.ensemble };
    const playedTogether = s.journal.includes(GardenData.ensemble.journalId) || s.ensemble.endsAt > 0;
    s.bonds = Object.fromEntries(Object.keys(GardenData.visitors).map(id => {
      const historicalGifts = GardenData.recipes.find(recipe => recipe.gift === id);
      const points = saved.bonds?.[id];
      const fromHistory = Math.min(50, s.craftStats[historicalGifts.id].gifted * 4 + (playedTogether ? 3 : 0));
      return [id, Number.isSafeInteger(points) && points >= 0 ? Math.min(50, points) : fromHistory];
    }));
    s.mealEffects = {};
    for (const { id, meal } of GardenData.recipes) {
      const entry = saved.mealEffects?.[id];
      if (Number.isFinite(entry?.startedAt) && Number.isFinite(entry?.endsAt) &&
          entry.endsAt > entry.startedAt && entry.endsAt - entry.startedAt <= meal.seconds * 1000) {
        s.mealEffects[id] = { startedAt: entry.startedAt, endsAt: entry.endsAt };
      }
    }
    this.unlockEnsemble();
  }

  save() {
    this.state.last = this.now();
    try {
      localStorage.setItem(GardenSimulation.saveKey, JSON.stringify(this.state));
      this.storageAvailable = true;
    } catch {
      this.storageAvailable = false;
    }
  }

  reset() {
    this.pendingJournals.length = 0;
    this.practiceRun = null;
    this.state = this.startState();
    this.change('存档已重置，新的小院准备好了。');
  }

  get outing() { return GardenData.outings[this.state.map]; }

  get practiceOrders() {
    return this.state.practiceOrders.active.map(id => GardenData.practiceOrders.find(order => order.id === id));
  }

  practiceStock(order) {
    const s = this.state;
    return (order.recipe ? s.crafts[order.recipe] : s.storage[order.stock]) || 0;
  }

  startPracticeOrder(id) {
    const order = this.practiceOrders.find(item => item.id === id);
    if (this.state.map !== 'practice' || this.practiceRun || !order?.track) return false;
    this.practiceRun = { id, track: order.track, remaining: order.seconds };
    return true;
  }

  advancePracticeOrder(seconds) {
    const run = this.practiceRun;
    if (!run || this.state.map !== 'practice') return;
    run.remaining -= seconds;
    if (run.remaining <= 0) this.completePracticeOrder(run.id);
  }

  unlockPracticeDecor() {
    const s = this.state;
    if (s.practiceOrders.completed < 3 || s.owned.includes('drum-rack')) return false;
    s.owned.push('drum-rack');
    return true;
  }

  completePracticeOrder(id) {
    const s = this.state;
    const progress = s.practiceOrders;
    const index = progress.active.indexOf(id);
    if (s.map !== 'practice' || index < 0) return false;
    const order = GardenData.practiceOrders.find(item => item.id === id);
    if (order.track) {
      if (this.practiceRun?.id !== id || this.practiceRun.remaining > 0) return false;
      this.practiceRun = null;
    } else {
      if (this.practiceStock(order) < order.amount) return false;
      const [bag, key] = order.recipe ? [s.crafts, order.recipe] : [s.storage, order.stock];
      bag[key] -= order.amount;
    }
    const orders = GardenData.practiceOrders;
    const other = progress.active[1-index];
    do {
      progress.active[index] = orders[progress.next].id;
      progress.next = (progress.next + 1) % orders.length;
    } while (progress.active[index] === id || progress.active[index] === other);
    progress.completed++;
    s.coins += order.coins;
    const seed = this.giveSeed([order.seed]);
    const unlocked = this.unlockPracticeDecor();
    this.change(`委托完成！获得 ${order.coins} 花币和 1 颗${seed}种子。${unlocked ? '迷你架子鼓花架已解锁，可到小院免费摆放。' : ''}`, 'discover');
    return true;
  }

  shelf(now = this.now()) {
    const window = GardenData.seedShelf.seconds * 1000;
    const cycle = Math.floor(now / window);
    const purchased = this.state.shelfPurchases;
    return {
      cycle, remaining: Math.ceil(((cycle + 1) * window - now) / 1000),
      offers: GardenData.seedShelf.rows.map((row, slot) => ({
        ...row[cycle % row.length], slot, id: `${cycle}-${slot}`,
        sold: purchased.cycle === cycle && purchased.slots.includes(slot)
      }))
    };
  }

  buyShelfOffer(id, payment) {
    const s = this.state;
    if (s.map !== 'records') return false;
    const { cycle, offers } = this.shelf();
    const offer = offers.find(item => item.id === id && !item.sold);
    if (!offer) return false;
    if (payment === 'iou' && s.iou) s.iou = null;
    else if (payment === 'coins' && s.coins >= offer.coins) s.coins -= offer.coins;
    else return false;
    if (s.shelfPurchases.cycle !== cycle) s.shelfPurchases = { cycle, slots: [] };
    s.shelfPurchases.slots.push(offer.slot);
    const bag = offer.midnight ? s.midnightSeeds : s.seeds;
    bag[offer.seed] = (bag[offer.seed] || 0) + offer.amount;
    const name = GardenData.cropById[offer.seed].name;
    this.change(`从神秘货架带走了 ${offer.amount} 颗${name}${offer.midnight ? '午夜倾向神秘种子' : '种子'}。`, 'discover');
    return true;
  }

  buyVinyl(id) {
    const s = this.state;
    const record = GardenData.vinyl[id];
    if (s.map !== 'records' || !Object.prototype.hasOwnProperty.call(GardenData.vinyl,id) || s.vinylOwned.includes(id) || s.coins < record.price) return false;
    s.coins -= record.price;
    s.vinylOwned.push(id);
    this.change(`已收藏《${record.title}》，可在配乐选择器中播放。`, 'discover');
    return true;
  }

  noteRhythm(score) {
    if (this.state.map!=='practice' || !Number.isInteger(score) || score<0 || score>4) return;
    if (score<=this.state.rhythmBest) return;
    this.state.rhythmBest=score;
    if (score>=3) this.write('trail-rhythm');
    this.change();
  }

  teaRestRemaining() {
    return Math.max(0,(this.state.teaRestUntil-this.now())/1000);
  }

  isSoothed() { return this.mealRemaining('tea')>0; }

  restAtTeahouse() {
    const s=this.state;
    if (s.map!=='flowers' || this.teaRestRemaining()>0) return false;
    s.mood *= .65;
    s.teaRestUntil=this.now()+60000;
    this.checkTrack();
    this.write('trail-tea');
    this.change('喝了一杯花茶，妄想值降低 35%。','meal-tea');
    return true;
  }

  restInYard() {
    const s = this.state;
    if (s.map !== 'yard' || !s.equipped.includes('tea')) return false;
    s.mood *= .85;
    this.checkTrack();
    this.change('波奇捧着茶杯想，今天可以慢一点。妄想值降低 15%。', 'sip');
    return true;
  }

  petJimihen() {
    this.state.mood *= .60;
    this.checkTrack();
    this.write('jimihen');
    this.change('吉米亨把脑袋往掌心里蹭了蹭。妄想值降低 40%。');
  }

  rewardFetch() {
    const s = this.state;
    if (this.random() < .35) {
      const seed = this.choose(['tomato', 'radish', 'strawberry']);
      s.seeds[seed] = (s.seeds[seed] || 0) + 1;
      this.change(`吉米亨放下木枝，还带回了一颗${GardenData.cropById[seed].name}种子。`, 'yard-fetch');
    } else {
      s.coins += 8;
      this.change('吉米亨叼回了木枝，又开心地跳了一下。花币 +8。', 'yard-fetch');
    }
  }

  wishOnStar() {
    const s = this.state;
    if (this.keyPeriod() !== 'night') return false;
    s.coins += 25;
    s.mood = Math.max(0, s.mood - 15);
    this.checkTrack();
    this.write('shooting-star');
    this.change('「希望下次弹错音，也能笑一下再接着弹……」花币 +25 · 妄想值 −15。', 'yard-wish');
    return true;
  }

  cycleYardLights() {
    const modes = Object.keys(GardenData.yardLightModes);
    const s = this.state;
    s.yardLights = modes[(modes.indexOf(s.yardLights) + 1) % modes.length];
    this.change(`琥珀串灯 · ${GardenData.yardLightModes[s.yardLights]}`);
  }

  change(message = '', cue = '', flash = null) {
    this.unlockEnsemble();
    this.save();
    const unlockedJournals = this.pendingJournals.splice(0);
    this.onChange?.({ message, cue, flash, unlockedJournals });
  }

  keyPeriod() { return this.state.period === 'auto' ? GardenData.periods[Math.floor(this.state.time / 30) % 4].id : this.state.period; }
  isNight() { return this.keyPeriod() === 'night' || this.state.weather === 'fog'; }
  eerieConditions() { return this.isNight() || this.state.mood >= 65; }

  activeAnomaly() {
    const s = this.state;
    const anomaly = GardenData.anomalies[s.map];
    return anomaly && this.eerieConditions() && !s.event && !s.journal.includes(anomaly.journal) ? anomaly : null;
  }

  resolveAnomaly(choice) {
    const s = this.state;
    const anomaly = this.activeAnomaly();
    if (!anomaly || ![0,1].includes(choice)) return false;
    if (choice === 1) {
      if (s.map === 'practice') s.mood = Math.min(100,s.mood + 10);
      else this.calm();
      this.change(anomaly.retreat);
      return true;
    }
    if (anomaly.coins) s.coins += anomaly.coins;
    if (anomaly.midnight) s.midnightSeeds[anomaly.seed] = (s.midnightSeeds[anomaly.seed] || 0) + 1;
    else if (anomaly.seed) this.giveSeed([anomaly.seed],true);
    this.write(anomaly.journal);
    this.change(anomaly.reply,anomaly.cue);
    return true;
  }

  canPlayMidnightEncore() {
    const s = this.state;
    return s.map === 'yard' && this.isNight() && !s.event && !this.isEnsembleActive() &&
      !s.journal.includes(GardenData.midnightEncore.journal) &&
      Object.values(GardenData.anomalies).every(anomaly => s.journal.includes(anomaly.journal));
  }

  unlockMidnightDecor() {
    const id = GardenData.midnightEncore.decor;
    if (!this.state.owned.includes(id)) this.state.owned.push(id);
  }

  playMidnightEncore() {
    if (!this.canPlayMidnightEncore()) return false;
    const s = this.state;
    const { journal, duration } = GardenData.midnightEncore;
    this.calm();
    s.clearUntil = s.time + duration;
    s.nextEvent = Math.max(s.nextEvent,s.clearUntil + 3);
    this.write(journal);
    this.unlockMidnightDecor();
    this.change('手账已添上一页《致同样躲在角落里的你》，星夜拨片风铃可在小院装扮中免费摆放。','midnight-encore');
    return true;
  }

  hasMidnightChime() { return this.state.equipped.includes(GardenData.midnightEncore.decor); }

  decorMutationBonus() {
    const owned = this.state.owned;
    return (owned.length - Number(owned.includes(GardenData.midnightEncore.decor))) * .03;
  }

  canVoid() {
    const s = this.state;
    return this.isNight() || s.mood >= 60 || (s.track === 'void' && s.ensemble.keepVoid);
  }

  ensembleProgress() {
    const s = this.state;
    const gifted = new Set(GardenData.recipes.filter(recipe => recipe.gift && s.craftStats[recipe.id].gifted > 0).map(recipe => recipe.gift)).size;
    const shopDecor = GardenData.decor.filter(item => !item.reward && !item.season);
    const decor = shopDecor.filter(item => s.owned.includes(item.id)).length;
    return { gifted, decor, decorTotal: shopDecor.length };
  }

  unlockEnsemble() {
    const e = this.state.ensemble;
    if (!e.unlocked) {
      const { gifted, decor, decorTotal } = this.ensembleProgress();
      e.unlocked = gifted === Object.keys(GardenData.visitors).length || decor === decorTotal;
    }
    return e.unlocked;
  }

  isEnsembleActive(now = this.now()) {
    const { startedAt, endsAt } = this.state.ensemble;
    return startedAt <= now && now < endsAt;
  }

  inviteEnsemble() {
    const s = this.state;
    const now = this.now();
    if (this.outing || !this.unlockEnsemble() || this.isEnsembleActive(now) || now < s.ensemble.readyAt) return false;
    const { duration, cooldown, growthBoost, mutationRate, journalId, encore } = GardenData.ensemble;
    s.ensemble.startedAt = now;
    s.ensemble.endsAt = now + duration * 1000;
    s.ensemble.readyAt = now + cooldown * 1000;
    s.ensemble.keepVoid = s.track === 'void';
    s.mood = 0;
    s.event = null;
    s.sheltered = false;
    s.shyUntil = 0;
    s.nextEvent = Math.max(s.nextEvent, s.time + duration + 12);
    this.write(journalId);
    for (const { id } of GardenData.ensemble.players) this.addBond(id,2);
    this.change(`${encore}开始！${duration} 秒内全场作物生长 +${Math.round(growthBoost * 100)}%，变异率 ${Math.round(mutationRate * 100)}%。`);
    return true;
  }

  isCold() {
    const s = this.state;
    if (!this.eerieConditions() || this.isEnsembleActive() || this.isSoothed()) return false;
    return Boolean(s.event || (s.time >= s.clearUntil && (s.track === 'void' || s.mood >= 70)));
  }

  setTrack(track) {
    if (!GardenData.tracks[track] || (track === 'void' && !this.canVoid())) return;
    const s = this.state;
    s.track = track;
    s.ensemble.keepVoid = track === 'void' && (s.ensemble.keepVoid || this.isEnsembleActive());
    if (track === 'folk' || track === 'rock') s.clearUntil = s.time + 3;
    if (track === 'folk') s.mood = Math.min(s.mood, 68);
    if (track === 'rock') s.mood = 0;
    const name = GardenData.tracks[track].name;
    this.change(`农田的吉他曲风已切换为「${name}」。`, 'click');
  }

  soundtrackId(ensemble = this.isEnsembleActive()) {
    const { track, soundtrack, weather } = this.state;
    if (ensemble) return 'ensemble';
    if (soundtrack !== 'auto') return soundtrack;
    if (track !== 'folk') return track;
    if (weather === 'rain') return 'rainfall';
    return { afternoon: 'sunlit', dusk: 'evening', night: 'starlight' }[this.keyPeriod()] || 'folk';
  }

  setSoundtrack(id) {
    if (!this.canUseSoundtrack(id) || this.state.soundtrack === id) return;
    this.state.soundtrack = id;
    if (id === 'auto') {
      this.change('配乐将自动跟随场景和吉他曲风。');
    } else {
      const title = GardenData.soundtracks[id].title;
      this.change(this.isEnsembleActive() ? `合奏结束后播放《${title}》。` : `已选择配乐《${title}》。`);
    }
  }

  canUseSoundtrack(id) {
    return id === 'auto' || (Object.prototype.hasOwnProperty.call(GardenData.soundtracks, id) &&
      (!Object.prototype.hasOwnProperty.call(GardenData.vinyl, id) || this.state.vinylOwned.includes(id)));
  }

  setPeriod(period) {
    this.state.period = period;
    this.checkTrack();
    this.change();
  }

  setSeason(id) {
    const s = this.state;
    if (id !== 'auto' && !GardenData.seasons.some(item => item.id === id)) return;
    s.seasonAuto = id === 'auto';
    if (!s.seasonAuto) s.season = id;
    s.seasonSince = s.time;
    this.change();
  }

  advanceSeason() {
    const s = this.state, { seasons, seasonSeconds } = GardenData;
    if (!s.seasonAuto || s.time - s.seasonSince < seasonSeconds) return false;
    const steps = Math.floor((s.time - s.seasonSince) / seasonSeconds);
    const index = seasons.findIndex(item => item.id === s.season);
    s.season = seasons[(index + steps) % seasons.length].id;
    s.seasonSince += steps * seasonSeconds;
    return true;
  }

  setWeather(weather) {
    this.state.weather = weather;
    if (weather === 'rain') {
      this.waterAll();
      this.write('rain');
    }
    this.checkTrack();
    this.change();
  }

  checkTrack() {
    if (this.state.track === 'void' && !this.canVoid()) this.state.track = 'folk';
  }

  selectSeed(crop) {
    this.state.selected = crop;
    this.change();
  }

  canPlant(crop) {
    const s = this.state;
    return Boolean(s.midnightSeeds[crop.id] || s.mystery[crop.id] || s.seeds[crop.id] || (s.discovered.length >= crop.unlock && s.coins >= crop.cost));
  }

  plant(index, seed = this.state.selected) {
    const s = this.state;
    const crop = GardenData.cropById[seed];
    if (!crop || !s.plots[index] || s.plots[index].crop) return false;
    if (!this.canPlant(crop)) {
      const text = s.discovered.length < crop.unlock ? '发现 12 种作物后可购买曼德拉草种子。' : `需要 ${crop.cost} 花币购买${crop.name}种子。`;
      this.onChange?.({ message: text, error: true });
      return false;
    }
    const midnight = Boolean(s.midnightSeeds[crop.id]);
    const lucky = !midnight && Boolean(s.mystery[crop.id]);
    if (midnight) s.midnightSeeds[crop.id]--;
    else if (lucky) s.mystery[crop.id]--;
    else if (s.seeds[crop.id]) s.seeds[crop.id]--;
    else s.coins -= crop.cost;
    s.plots[index] = this.newPlot(crop.id, 0, s.weather === 'rain');
    s.plots[index].lucky = lucky;
    if (midnight) s.plots[index].midnight = true;
    this.change(`种下了一颗${crop.name}。`, 'plant', { type: 'plant', indices: [index] });
    return true;
  }

  touchPlot(index, plantingOnly = false) {
    const p = this.state.plots[index];
    if (!p) return false;
    if (!p.crop) return this.plant(index);
    if (plantingOnly) return false;
    if (p.form) return this.harvestPlots([index]);
    if (this.needsWater(p)) {
      p.wet = true;
      this.change('浇过的作物生长速度增加 30%。', 'water', { type: 'water', indices: [index] });
    } else {
      const crop = GardenData.cropById[p.crop];
      this.onChange?.({ message: `${crop.name}还在长，已经完成 ${Math.floor(p.growth * 100)}%。` });
    }
    return true;
  }

  needsWater(plot) { return Boolean(plot.crop && !plot.form && !plot.wet); }

  waterAll() {
    const watered = [];
    this.state.plots.forEach((plot, index) => {
      if (!this.needsWater(plot)) return;
      plot.wet = true;
      watered.push(index);
    });
    return watered;
  }

  waterField() {
    const indices = this.waterAll();
    if (!indices.length) return false;
    this.change(`给 ${indices.length} 株作物浇了水，湿润的地块生长速度增加 30%。`, 'water', {
      type: 'water', indices, acrossField: true
    });
    return true;
  }

  harvestAll() { return this.harvestPlots(this.state.plots.keys(), true); }

  harvestPlots(indices, bulk = false) {
    const s = this.state;
    const harvested = [];
    const basket = new Map();
    let newCount = 0;
    for (const index of indices) {
      const plot = s.plots[index];
      if (!plot?.form) continue;
      const variant = GardenData.cropById[plot.crop].variants[plot.form];
      if (this.receiveCrop(variant)) newCount++;
      basket.set(variant.name, (basket.get(variant.name) || 0) + 1);
      harvested.push(index);
      s.plots[index] = this.newPlot();
    }
    if (!harvested.length) return false;
    this.write('first');
    const summary = bulk ? `一口气收进了 ${harvested.length} 件作物${newCount ? `，其中 ${newCount} 种为新发现！` : '。'} ` : '';
    const contents = Array.from(basket, ([name, count]) => `+${count} ${name}`).join('、');
    const discovery = !bulk && newCount ? ' · 新发现！' : '';
    this.change(`${summary}${contents}（已入仓库，可卖出或加工）${discovery}`, newCount ? 'discover' : 'harvest', {
      type: 'harvest', indices: harvested
    });
    return true;
  }

  write(id) {
    if (this.state.journal.includes(id)) return;
    this.state.journal.push(id);
    this.pendingJournals.push(id);
  }

  receiveCrop(variant) {
    const s = this.state;
    s.storage[variant.id] = (s.storage[variant.id] || 0) + 1;
    if (s.discovered.includes(variant.id)) return false;
    s.discovered.push(variant.id);
    if (['folk','blues','rock'].includes(variant.form)) this.write(variant.form);
    return true;
  }

  mealRemaining(id, now = this.now()) {
    const window = this.state.mealEffects[id];
    return window && window.startedAt <= now ? Math.max(0, Math.ceil((window.endsAt - now) / 1000)) : 0;
  }

  foodBoosts(now) {
    const s = this.state;
    const boost = { growth: 0, mutation: 0, rock: s.rockUntil > s.time ? GardenData.recipeById.roast.meal.rock : 0 };
    for (const { id, meal } of GardenData.recipes) {
      if (!this.mealRemaining(id, now)) continue;
      boost.growth += meal.growth || 0;
      boost.mutation += meal.mutation || 0;
      boost.rock = Math.max(boost.rock, meal.rock || 0);
    }
    return boost;
  }

  advancePlots(seconds, offline = false) {
    const s = this.state;
    const now = this.now();
    const light = Math.max(0, s.lightUntil - s.time);
    if (!offline) {
      this.growPlots(seconds, light > 0 ? seconds : 0, this.isEnsembleActive(now), this.foodBoosts(now));
      return;
    }
    const from = now - seconds * 1000;
    const breaks = new Set([from, now]);
    for (const { startedAt, endsAt } of [s.ensemble, ...Object.values(s.mealEffects)]) {
      if (startedAt > from && startedAt < now) breaks.add(startedAt);
      if (endsAt > from && endsAt < now) breaks.add(endsAt);
    }
    const times = [...breaks].sort((a, b) => a - b);
    for (let i = 1; i < times.length; i++) {
      const start = times[i - 1], span = (times[i] - start) / 1000;
      const lit = Math.min(span, Math.max(0, light - (start - from) / 1000));
      this.growPlots(span, lit, this.isEnsembleActive(start), this.foodBoosts(start));
    }
  }

  growPlots(seconds, litSeconds, ensemble, food) {
    if (seconds <= 0) return;
    const s = this.state;
    const rate = 1 + GardenData.tracks[s.track].boost + (ensemble ? GardenData.ensemble.growthBoost : 0) + food.growth;
    for (const plot of s.plots) {
      if (!plot.crop || plot.form) continue;
      if (s.weather === 'rain') plot.wet = true;
      const crop = GardenData.cropById[plot.crop];
      const delta = (seconds * (rate + (plot.wet ? .3 : 0)) + litSeconds * .5) / crop.seconds;
      this.grow(plot, delta, ensemble, food);
    }
  }

  grow(plot, increase, ensemble = this.isEnsembleActive(), food = this.foodBoosts(this.now())) {
    if (plot.form || !plot.crop) return;
    const s = this.state;
    const crop = GardenData.cropById[plot.crop];
    const delta = Math.min(1 - plot.growth, increase);
    const style = ensemble && !(s.track in crop.variants) ? 'folk' : s.track;
    plot.exposure[style] = (plot.exposure[style] || 0) + delta;
    plot.growth = Math.min(1, plot.growth + delta);
    if (plot.growth < .999999) return;
    plot.growth = 1;
    const midnightBonus = this.hasMidnightChime()
      ? GardenData.decor.find(item => item.id === GardenData.midnightEncore.decor).midnightBonus : 0;
    if (plot.midnight && crop.variants.void) {
      plot.form = this.random() < GardenData.seedShelf.midnightChance + midnightBonus ? 'void' : 'normal';
      return;
    }
    const candidates = Object.entries(plot.exposure).filter(([form]) => form in crop.variants);
    const total = candidates.reduce((sum, [,value]) => sum + value, 0);
    let roll = this.random() * total;
    const styleRoll = candidates.find(([,value]) => (roll -= value) <= 0)?.[0] || (ensemble ? 'folk' : 'normal');
    const bonus = this.decorMutationBonus();
    const midnight = styleRoll === 'void';
    const foodBonus = food.mutation + (styleRoll === 'rock' ? food.rock : 0);
    const baseChance = ensemble ? GardenData.ensemble.mutationRate
      : Math.min(.8, (midnight ? .28 : .42) + bonus + foodBonus + (midnight && s.weather === 'fog' ? .13 : 0) + (midnight && plot.lucky ? .38 : 0));
    const chance = baseChance + (midnight ? midnightBonus : 0);
    plot.form = this.random() < chance ? styleRoll : 'normal';
  }

  offline(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    this.advancePlots(seconds, true);
  }

  tick(delta, heldVisitor = null, allowEvent = true) {
    const s = this.state;
    const ensemble = this.isEnsembleActive();
    const withVisitor = !ensemble && heldVisitor && s.visitor === heldVisitor && s.time < heldVisitor.leaves;
    if (withVisitor) {
      heldVisitor.walkPause = (heldVisitor.walkPause || 0) + delta;
      heldVisitor.leaves += delta;
      s.nextVisit += delta;
      s.nextInvitation += delta;
    }
    const soothed = this.isSoothed();
    const wasVoid = this.canVoid();
    const oldTrack = s.track;
    const oldPeriod = this.keyPeriod();
    s.time += delta;
    const seasonChanged = this.advanceSeason();
    if (withVisitor) s.nextEvent = Math.max(s.nextEvent, s.time + 3);
    const drift = GardenData.tracks[s.track].mood;
    s.mood = ensemble || soothed ? 0 : Math.max(0, Math.min(100, s.mood + drift * delta));
    this.checkTrack();
    this.advancePlots(delta);
    if (s.visitor && s.time >= s.visitor.leaves) {
      s.visitor = null;
      this.onChange?.({});
    }
    if (!this.outing && !ensemble && !s.visitor && s.time >= s.nextVisit) this.arrive();
    if (allowEvent && !this.outing && !ensemble && !withVisitor && !soothed && !s.event && !this.canPlayMidnightEncore() &&
        s.time >= s.nextEvent && (this.isNight() || s.mood >= 70)) {
      const candidates = GardenData.events.filter(event => event.id !== s.lastEvent);
      s.event = this.choose(candidates).id;
      s.lastEvent = s.event;
      this.change('', 'eerie');
    }
    if (seasonChanged) this.change();
    else if (oldTrack !== s.track || oldPeriod !== this.keyPeriod() || wasVoid !== this.canVoid()) this.onChange?.({});
  }

  sell(id) {
    const s = this.state;
    const variant = GardenData.variantById[id];
    if (!variant || !s.storage[id]) return;
    s.storage[id]--;
    s.coins += variant.price;
    this.change(`售出${variant.name}，获得 ${variant.price} 花币。`, 'harvest');
  }

  sellAll() {
    const s = this.state;
    const sum = GardenData.variants.reduce((total, variant) => total + (s.storage[variant.id] || 0) * variant.price, 0);
    if (!sum) return;
    s.storage = {};
    s.coins += sum;
    this.change(`售出整篮收获，获得 ${sum} 花币。`, 'harvest');
  }

  stockFor(key) {
    return GardenData.variants.filter(item => key === 'midnight' ? item.form === 'void' : item.crop === key);
  }

  materialCount(key) {
    return this.stockFor(key).reduce((total, item) => total + (this.state.storage[item.id] || 0), 0);
  }

  canMake(recipe) {
    return Boolean(this.ingredients(recipe));
  }

  ingredients(recipe) {
    const { midnight, ...needs } = recipe.cost;
    if (!midnight) return this.pickIngredients(needs, this.state.storage);

    // Try each midnight variant so a required crop can still fill its own slot.
    const stock = this.state.storage;
    const eligible = this.stockFor('midnight').filter(item => stock[item.id]).sort((a,b) => a.price - b.price);
    for (const item of eligible) {
      const rest = this.pickIngredients(needs, { ...stock, [item.id]: stock[item.id] - 1 });
      if (rest) return { ...rest, [item.id]: (rest[item.id] || 0) + 1 };
    }
    return null;
  }

  pickIngredients(needs, stock) {
    const use = {};
    for (const [key, amount] of Object.entries(needs)) {
      let remaining = amount;
      for (const item of this.stockFor(key).sort((a,b) => a.price - b.price)) {
        const take = Math.min(remaining, stock[item.id] || 0);
        if (!take) continue;
        use[item.id] = take;
        remaining -= take;
        if (!remaining) break;
      }
      if (remaining) return null;
    }
    return use;
  }

  craft(recipe) {
    const picked = this.ingredients(recipe);
    if (!picked) return;
    const s = this.state;
    for (const [id, amount] of Object.entries(picked)) s.storage[id] -= amount;
    s.crafts[recipe.id] = (s.crafts[recipe.id] || 0) + 1;
    s.craftStats[recipe.id].made++;
    this.change(`做好了《${recipe.name}》。`, 'discover');
  }

  canGift(recipe) {
    const { visitor } = this.state;
    return Boolean(recipe.gift && visitor?.id === recipe.gift && !visitor.gifted && this.canTalk(visitor));
  }

  craftAction(recipe, action) {
    const s = this.state;
    if (!recipe || !s.crafts[recipe.id] || !['sell', 'gift', 'use'].includes(action)) return;
    if (action === 'gift' && !this.canGift(recipe)) return;
    s.crafts[recipe.id]--;
    if (action === 'sell') {
      s.coins += recipe.worth;
      this.change(`手作售出，获得 ${recipe.worth} 花币。`, 'harvest');
    } else if (action === 'gift') {
      s.visitor.gifted = true;
      s.craftStats[recipe.id].gifted++;
      this.addBond(recipe.gift,4);
      s.guestbook.push({ visitor: recipe.gift, recipe: recipe.id, text: recipe.giftLine, at: this.now() });
      s.coins += recipe.worth * 2;
      if (recipe.gift === 'ryo') this.giveSeed(['rose','mandrake'], true);
      if (recipe.gift === 'kita') s.lightUntil = Math.max(s.lightUntil, s.time + 60);
      this.write('friends');
      this.change(`${recipe.giftLine} 回礼 ${recipe.worth * 2} 花币。`, 'visit',
        { type: 'dialogue', character: recipe.gift, text: recipe.giftLine, visit: s.visitor });
    } else {
      const { meal, id, name } = recipe;
      const now = this.now();
      const indices = meal.water ? this.waterAll() : [];
      s.mealEffects[id] = { startedAt: now, endsAt: now + meal.seconds * 1000 };
      if (meal.mood) s.mood = Math.max(0, s.mood - meal.mood);
      if (meal.rock) s.rockUntil = 0; // Move the older play-time boost to the new clock.
      if (meal.soothe) {
        this.calm('folk');
        s.event = null;
        this.write('tea');
      }
      this.change(`${meal.verb}了一份${name}。 ${meal.text}`, 'meal-' + id,
        { type: 'meal', recipe: id, indices });
    }
    return true;
  }

  giveSeed(ids, mystery = false) {
    const id = this.choose(ids);
    const bag = this.state[mystery ? 'mystery' : 'seeds'];
    bag[id] = (bag[id] || 0) + 1;
    return GardenData.cropById[id].name;
  }

  calm(track = '') {
    const s = this.state;
    if (track) s.track = track;
    else if (s.track === 'void') s.track = 'folk';
    if (s.track !== 'void') s.ensemble.keepVoid = false;
    s.mood = 0;
    s.clearUntil = s.time + 3;
  }

  canInviteVisitor() {
    const s=this.state;
    return !this.outing && !s.visitor && !s.event && !this.isEnsembleActive() && s.time>=s.nextInvitation;
  }

  inviteVisitor(id) {
    if (!Object.prototype.hasOwnProperty.call(GardenData.visitors,id) || !this.canInviteVisitor()) return false;
    this.arrive(id);
    return true;
  }

  arrive(id = this.choose(Object.keys(GardenData.visitors).filter(key => key !== this.state.lastVisitor))) {
    const s = this.state;
    s.lastVisitor = id;
    s.visitor = { id, start: s.time, leaves: s.time + GardenData.visit.duration, spoken: false, gifted: false, target: null, moved: 0, porch: s.weather === 'rain' };
    s.nextInvitation = s.time + GardenData.visit.invitationGap;
    s.nextVisit = s.time + this.between(60,120);
    this.change(`${GardenData.visitors[id].name}沿着石子小径来串门了。`, 'visit');
  }

  canTalk(visit = this.state.visitor) {
    const s = this.state;
    if (this.outing || !visit || visit !== s.visitor || !Object.prototype.hasOwnProperty.call(GardenData.visitors,visit.id) || s.event || this.isEnsembleActive()) return false;
    const {age,remaining,departure}=GardenData.visit.timing(visit,s.time);
    return age>=GardenData.visit.arrivalSeconds && remaining>departure;
  }

  addBond(id, points) {
    this.state.bonds[id] = Math.min(50, this.state.bonds[id] + points);
  }

  hearts(id) {
    return GardenData.bondHearts.filter(points => this.state.bonds[id] >= points).length;
  }

  companionContext(id) {
    const { weather, mood } = this.state;
    const { weather: lines, period, uneasy } = GardenData.friendContext;
    return [lines[weather]?.[id], period[this.keyPeriod()], mood >= 60 ? uneasy[id] : ''].filter(Boolean).join('');
  }

  canShareMeal(recipe, id, visit) {
    if (!recipe || !this.state.crafts[recipe.id] || !GardenData.shareReplies[id]?.[recipe.id]) return false;
    if (visit) return visit.id === id && this.canTalk(visit);
    return this.outing?.friend === id && this.state.visitor?.id !== id && !this.isEnsembleActive();
  }

  shareMeal(recipe, id, visit) {
    if (!this.canShareMeal(recipe, id, visit)) return false;
    const s = this.state;
    const reaction = GardenData.shareReplies[id][recipe.id];
    const mood = Math.min(s.mood, { pie: 6, soup: 4, jam: 5, roast: 5, tea: 12 }[recipe.id]);
    s.crafts[recipe.id]--;
    this.addBond(id,3);
    s.mood -= mood;
    s.nextEvent = Math.max(s.nextEvent, s.time + 5);
    const thanks = id === 'ryo'
      ? `凉留了 1 颗${this.giveSeed(['radish','strawberry','tomato'])}种子。`
      : `${GardenData.visitors[id].name}在碟边放下了 5 花币。`;
    if (id !== 'ryo') s.coins += 5;
    const relief = Math.round(mood) ? ` 妄想值降低 ${Math.round(mood)} 点。` : '';
    this.change(`${GardenData.visitors[id].name} · ${reaction} ${thanks}${relief}`,
      'meal-' + recipe.id, { type: 'meal', recipe: recipe.id, indices: [], share: { id, visit, area: s.map, reaction } });
    return true;
  }

  talk(visit = this.state.visitor) {
    const s = this.state;
    if (!this.canTalk(visit)) return false;
    const v = visit;
    const who = GardenData.visitors[v.id];
    const context = this.companionContext(v.id);
    const night = this.isNight() || s.mood >= 65;
    let line = v.spoken && typeof v.line === 'string' ? v.line : night ? who.night : who.day;
    let reward = '';
    if (!v.spoken) {
      v.spoken = true;
      this.addBond(v.id,1);
      this.write('friends');
      if (v.id === 'nijika') {
        this.waterAll();
        this.calm();
        const count = this.random() < .5 ? 1 : 2;
        const names = Array.from({ length: count }, () => this.giveSeed(['blueberry','pumpkin','mushroom','rose']));
        reward = `虹夏浇了田，还带来了${names.join('、')}种子。`;
      } else if (v.id === 'ryo') {
        let best = 0;
        v.target = null;
        for (let i = 0; i < s.plots.length; i++) {
          const plot = s.plots[i];
          const price = plot.form ? GardenData.cropById[plot.crop].variants[plot.form].price : 0;
          if (price > best) { best = price; v.target = i; }
        }
        if (v.target !== null) {
          s.plots[v.target] = this.newPlot();
          v.moved = s.time;
          s.iou = { index: v.target, at: s.time };
          reward = '凉留下了手写白条，点一下可以换稀有种子。';
        } else if (!night) line = who.empty;
      } else {
        this.calm();
        s.mood = 8;
        s.lightUntil = Math.max(s.lightUntil, s.time + 25);
        s.shyUntil = s.time + 6;
        reward = '喜多的暖光让全院作物在接下来 25 秒长得快 50%。';
      }
      v.line = line;
    }
    this.change(reward || `${who.name} · ${line}`, 'visit', { type: 'dialogue', character: v.id, text: line, context, visit: v });
    return true;
  }

  redeem() {
    if (!this.state.iou) return;
    this.state.iou = null;
    const seed = this.giveSeed(['blueberry','pumpkin','mushroom','rose','mandrake'], true);
    this.change(`白条换来了一颗${seed}神秘种子。`, 'discover');
  }

  resolve(index) {
    const s = this.state;
    const event = s.event;
    if (!event) return;
    s.event = null;
    s.nextEvent = s.time + this.between(90,150);
    let result;
    if (event === 'listener' && index === 0) {
      this.calm('rock');
      s.coins += 80;
      result = '剪影轻轻鞠躬，留下了 80 花币。';
    } else if (event === 'listener') {
      this.giveSeed(['blueberry','pumpkin','mushroom','rose','mandrake'], true);
      this.write('applause');
      s.shyUntil = s.time + 5;
      result = '箱缝外落下一颗神秘种子。那人轻轻拍了两下手。';
    } else if (event === 'soil' && index === 0) {
      const crop = this.choose(GardenData.variants.filter(variant => variant.form === 'void'));
      this.receiveCrop(crop);
      s.mood = Math.min(100, s.mood + 20);
      result = `挖出了${crop.name}，已收进仓库并记入图鉴。`;
    } else if (event === 'soil') {
      this.calm('folk');
      s.coins += 60;
      result = '暗土悄悄退去，小花旁留下了 60 花币。';
    } else if (index === 0) {
      s.plots.forEach(plot => this.grow(plot, .5));
      this.write('echo');
      result = '琴声奇妙地叠在一起，全院作物的成熟进度增加了 50%。';
    } else {
      this.calm();
      this.receiveCrop(GardenData.cropById.tomato.variants.blues);
      result = '风灯照亮屋檐，箱子里滚出一颗缩壳害羞番茄。';
    }
    this.change(result, 'discover');
  }

  toggleDecor(item) {
    const s = this.state;
    if (!item) return;
    if (!s.owned.includes(item.id)) {
      if (item.reward || s.coins < item.price) return;
      s.coins -= item.price;
      s.owned.push(item.id);
      s.equipped.push(item.id);
    } else if (s.equipped.includes(item.id)) {
      s.equipped = s.equipped.filter(id => id !== item.id);
      if (item.id === 'box') s.sheltered = false;
    } else s.equipped.push(item.id);
    this.change(s.equipped.includes(item.id) ? `已布置${item.name}。` : `已收起${item.name}。`, 'click');
  }

  toggleBox() {
    const s = this.state;
    if (!s.equipped.includes('box')) return;
    s.sheltered = !s.sheltered;
    if (s.sheltered) this.write('box');
    this.change(s.sheltered ? '波奇躲进箱子了。再点一次，叫她出来弹琴。' : '纸箱动了一下，波奇又回到了吉他旁。', 'click');
  }

  expand() {
    const s = this.state;
    const price = s.size === 3 ? 200 : 600;
    if (s.size >= 5 || s.coins < price) return;
    const old = s.size;
    const plots = s.plots;
    s.size++;
    s.coins -= price;
    const remap = index => Math.floor(index / old) * s.size + index % old;
    if (s.iou) s.iou.index = remap(s.iou.index);
    if (s.visitor?.target != null) s.visitor.target = remap(s.visitor.target);
    s.plots = Array.from({ length: s.size ** 2 }, (_,i) => {
      const col = i % s.size, row = Math.floor(i / s.size);
      return col < old && row < old ? plots[row * old + col] : this.newPlot();
    });
    this.write('expand');
    this.change(`农田扩建为 ${s.size} × ${s.size}。`, 'discover');
  }
}

GardenSimulation.saveKey = 'bocchi-tranquil-garden-v1';
