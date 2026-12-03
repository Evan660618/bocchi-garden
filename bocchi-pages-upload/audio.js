const GardenAudio = (() => {
  const themeTitle = '露台的第一阵风';
  // D major, 6/8. Each melody tuple is [eighth-note position, MIDI pitch, length in eighths].
  const courtyard = [
    { bass: 50, chord: [57, 62, 66], melody: [[1,66,1],[2,69,1],[3,71,2],[5,69,1]] },
    { bass: 49, chord: [57, 61, 64], melody: [[0,64,2],[2,66,1],[4,69,2]] },
    { bass: 47, chord: [54, 62, 66], melody: [[0,66,2],[2,69,1],[3,74,2],[5,73,1]] },
    { bass: 43, chord: [55, 59, 66], melody: [[0,71,3],[4,67,2]] },
    { bass: 52, chord: [55, 59, 62], melody: [[0,64,2],[2,67,1],[3,71,2],[5,74,1]] },
    { bass: 42, chord: [57, 62, 66], melody: [[0,73,2],[2,69,1],[4,66,2]] },
    { bass: 43, chord: [55, 59, 64], melody: [[1,67,1],[2,69,1],[3,71,2],[5,76,1]] },
    { bass: 45, chord: [57, 61, 67], melody: [[0,74,2],[2,73,1],[3,69,3]] },
    { bass: 47, chord: [57, 62, 66], melody: [[0,74,2],[2,76,1],[3,78,2],[5,76,1]] },
    { bass: 43, chord: [55, 59, 66], melody: [[0,74,2],[2,71,1],[4,69,2]] },
    { bass: 50, chord: [57, 64, 66], melody: [[0,69,2],[2,66,1],[3,64,2],[5,66,1]] },
    { bass: 45, chord: [57, 61, 66], melody: [[0,69,3],[4,73,2]] },
    { bass: 52, chord: [55, 59, 62], melody: [[1,71,1],[2,67,1],[3,64,2],[5,66,1]] },
    { bass: 43, chord: [55, 59, 66], melody: [[0,67,2],[2,69,1],[3,74,2],[5,71,1]] },
    { bass: 45, chord: [57, 62, 67], melody: [[0,69,3],[3,67,1],[4,66,1],[5,64,1]] },
    { bass: 50, chord: [57, 62, 66], melody: [[0,62,4]] }
  ];
  // Each scene bar contains the bass, three chord tones, and a melody with rests.
  const sunlit = [
    [55,[62,67,71],[[0,71,1.5],[2,69,1],[3,67,2],[6,74,2]]],
    [54,[62,66,69],[[0,76,2],[2,74,1],[4,69,3]]],
    [52,[59,64,67],[[0,71,1],[1,74,1],[2,76,2],[5,79,2],[7,76,1]]],
    [48,[55,62,64],[[0,74,2],[3,71,1],[4,67,3]]],
    [45,[57,60,64],[[0,72,1.5],[2,71,1],[3,69,2],[6,76,2]]],
    [50,[57,62,66],[[0,74,2],[2,72,1],[4,69,2],[6,66,2]]],
    [55,[59,62,67],[[0,67,2],[3,71,1],[4,74,3]]],
    [48,[55,60,67],[[0,79,2],[2,76,1],[3,74,1],[5,71,2]]],
    [52,[59,64,67],[[0,76,2],[2,74,1],[4,71,2],[6,67,2]]],
    [45,[57,60,64],[[0,69,2],[3,72,1],[4,76,2],[7,74,1]]],
    [50,[57,60,66],[[0,72,1],[1,69,1],[3,66,2],[6,69,1]]],
    [55,[62,67,71],[[0,67,4],[6,69,1]]]
  ];
  const rainfall = [
    [45,[57,60,64],[[0,69,2],[2,72,1],[4,71,2]]],
    [41,[57,60,65],[[0,69,2],[3,65,2]]],
    [52,[55,60,64],[[0,67,2],[2,72,1],[3,76,3]]],
    [43,[55,59,62],[[1,74,2],[4,71,1],[5,67,1]]],
    [50,[57,60,65],[[0,69,1],[1,72,1],[3,77,2],[5,76,1]]],
    [52,[55,59,62],[[0,74,2],[3,71,2]]],
    [41,[57,60,64],[[0,72,3],[4,69,2]]],
    [40,[56,59,64],[[0,68,2],[2,71,1],[3,76,3]]],
    [45,[57,60,64],[[0,81,2],[3,76,2],[5,74,1]]],
    [41,[57,60,65],[[0,72,2],[3,69,2],[5,65,1]]],
    [48,[55,60,64],[[0,67,1],[1,69,1],[2,72,2],[5,76,1]]],
    [43,[55,59,64],[[0,74,2],[3,71,2]]],
    [50,[57,60,65],[[0,72,2],[3,69,2],[5,65,1]]],
    [41,[57,60,65],[[0,69,2],[2,72,1],[4,77,2]]],
    [40,[56,62,64],[[0,76,2],[3,71,1],[4,68,2]]],
    [45,[57,60,64],[[0,69,4]]]
  ];
  const evening = [
    [51,[55,58,63],[[0,67,2],[2,70,1],[4,72,2]]],
    [50,[58,62,65],[[0,74,3],[4,70,2]]],
    [48,[55,60,63],[[0,75,2],[2,74,1],[4,72,2]]],
    [44,[56,60,63],[[0,70,2],[3,68,1],[4,67,2]]],
    [53,[56,60,65],[[0,68,1],[1,72,1],[3,77,3]]],
    [46,[58,62,68],[[0,75,2],[2,74,1],[4,70,2]]],
    [51,[55,58,63],[[0,67,2],[2,70,1],[3,75,3]]],
    [48,[55,60,63],[[0,72,2],[3,70,1],[4,67,2]]],
    [44,[56,60,63],[[0,68,2],[2,72,1],[4,75,2]]],
    [43,[55,62,65],[[0,74,2],[3,70,2],[5,67,1]]],
    [46,[58,62,65],[[0,65,2],[2,68,2],[4,70,1]]],
    [51,[55,58,63],[[0,63,4]]]
  ];
  const starlight = [
    [48,[55,60,64],[[0,76,2.5],[3,79,2],[6,74,2]]],
    [47,[55,62,67],[[0,71,3],[5,74,2]]],
    [45,[57,60,64],[[1,72,2],[4,69,3]]],
    [41,[57,60,64],[[0,67,2],[3,69,2],[6,72,2]]],
    [52,[55,60,64],[[0,76,3],[5,79,2]]],
    [50,[57,60,65],[[0,77,3],[4,76,2],[7,72,1]]],
    [43,[55,60,62],[[0,74,3],[5,72,2]]],
    [43,[55,59,62],[[0,71,4]]],
    [45,[57,60,64],[[0,72,2],[3,76,2],[6,81,2]]],
    [41,[57,60,64],[[0,79,3],[5,76,2]]],
    [43,[55,59,62],[[0,74,2],[3,71,2],[6,67,2]]],
    [48,[55,60,64],[[0,72,5]]]
  ];
  const scores = {
    folk: { interval: .345, steps: 6, bars: courtyard },
    sunlit: { interval: .315, steps: 8, bars: sunlit, lead: 'nylon', harmony: 'felt',
      pattern: [0,1,2,-1,0,2,1,-1], secondBass: 4, bells: true, room: [.15,.10,.17] },
    rainfall: { interval: .39, steps: 6, bars: rainfall, lead: 'felt', harmony: 'nylon',
      pattern: [-1,0,2,1,-1,2], secondBass: 3, brushes: true, room: [.28,.13,.23] },
    evening: { interval: .43, steps: 6, bars: evening, lead: 'nylon', harmony: 'nylon',
      pattern: [0,-1,1,2,0,1], secondBass: 4, room: [.22,.10,.20] },
    starlight: { interval: .42, steps: 8, bars: starlight, lead: 'felt', harmony: 'felt',
      pattern: [0,-1,1,-1,2,-1,1,-1], secondBass: 4, bells: true, room: [.42,.15,.27] },
    'trail-pines': { interval: .38, steps: 6, lead: 'nylon', harmony: 'felt',
      pattern: [0,1,-1,2,0,-1], secondBass: 4, room: [.30,.12,.24], bars: [
        [45,[57,61,64],[[0,69,1],[1,76,1],[2,81,1],[3,78,1],[4,76,2]]],
        [42,[54,57,64],[[0,73,2],[3,69,1],[4,66,2]]],
        [50,[57,62,66],[[1,69,1],[2,74,2],[4,78,2]]],
        [52,[56,59,64],[[0,76,2],[3,71,2]]],
        [45,[57,61,64],[[0,69,1],[1,73,1],[2,76,2],[4,81,2]]],
        [54,[57,61,64],[[0,78,2],[2,76,1],[4,73,2]]],
        [50,[57,62,66],[[0,74,2],[2,73,1],[3,69,2]]],
        [45,[57,61,64],[[1,69,4]]]
      ] },
    'trail-rain': { interval: .43, steps: 6, lead: 'felt', harmony: 'nylon', brushes: true,
      pattern: [-1,0,1,-1,2,1], secondBass: 3, room: [.38,.13,.26], bars: [
        [48,[55,60,63],[[0,72,1],[1,79,1],[2,75,1],[3,82,1],[4,79,2]]],
        [44,[55,60,63],[[0,75,2],[3,72,2]]],
        [46,[53,58,62],[[1,70,1],[2,74,2],[5,77,1]]],
        [43,[55,58,62],[[0,74,2],[4,70,2]]],
        [48,[55,60,63],[[0,79,2],[2,75,1],[4,72,2]]],
        [41,[53,56,60],[[1,72,1],[2,75,2],[4,77,2]]],
        [43,[55,58,62],[[0,74,2],[2,70,2],[5,67,1]]],
        [48,[55,60,63],[[0,72,3],[4,67,2]]]
      ] },
    blues: { interval: .42, notes: [[45,57,60,63,64,67,64,63],[50,57,60,65,62,65,60,57],[45,57,60,63,64,60,57,55],[52,59,62,68,67,64,63,60]] },
    rock: { interval: .23, notes: [[43,55,62,55,43,55,62,67],[46,58,65,58,46,58,65,70],[41,53,60,53,41,53,60,65],[48,55,60,67,48,55,60,64]] },
    void: { interval: .56, notes: [[40,55,58,61,64,61,58,55],[42,57,60,63,66,63,60,57],[37,52,55,58,61,58,55,52],[39,54,57,60,63,60,57,54]] },
    ensemble: {
      interval: .32,
      notes: [[60,64,67,71,72,67,64,62],[57,60,64,67,69,64,60,62],[57,60,64,65,69,65,64,60],[59,62,67,69,71,67,62,55]],
      accompaniment: [[55,64],[52,60],[53,60],[55,62]],
      roots: [48,45,41,43]
    }
  };
  scores['vinyl-rain'] = { ...scores.rainfall, interval: .46, pattern: [0,-1,2,1,-1,0], room: [.30,.10,.20] };
  scores['vinyl-pines'] = { ...scores['trail-pines'], interval: .41, harmony: 'nylon', pattern: [0,2,1,-1,0,2] };
  scores['vinyl-stars'] = { ...scores.starlight, interval: .53, harmony: 'nylon', pattern: [0,-1,2,1,-1,2,-1,1] };
  const cues = {
    water: [72, 76], plant: [62, 65], harvest: [72, 76, 79], discover: [67, 72, 76, 81],
    visit: [62, 69, 74], eerie: [43, 46], click: [69], eat: [67, 72], sip: [72, 76],
    wave: [74, 78], bass: [45, 52], shutter: [77, 84],
    'trail-chime': [76, 81, 83, 88], 'trail-record-a': [45, 52, 57, 54, 52],
    'trail-record-b': [48, 55, 51, 58, 55], 'trail-metronome': [76],
    'yard-wish': [81, 88, 93, 95], 'yard-umbrella': [83, 90], 'yard-pinwheel': [76, 81, 85],
    'yard-stove': [60, 74], 'yard-snowman': [84, 79, 91], 'yard-fetch': [69, 76, 81],
    'yard-chime': [76, 81, 83], 'yard-amp': [55, 62, 67, 71], 'yard-drum': [48, 50, 77],
    'midnight-drum': [57, 64, 69, 71],
    'midnight-tea': [76, 81],
    'midnight-record': [69, 72, 76, 74, 71].reverse(),
    'midnight-encore': [57, 64, 69, 71, 69, 64, 62, 67, 71, 74, 72, 69]
  };
  const Audio = window.AudioContext || window.webkitAudioContext;
  const outputLevel = .58;
  let context, master, eerieBus, cueEcho, music, noise, nylonWave, feltWave, timer, track = 'folk', muted = false;
  let beforeEnsemble, vinylTexture = true;
  let attempted = false, lastResume = -Infinity, startingUntil = 0;
  let lastAudioTime = 0, clockProgressedAt = 0, queuedCue;
  let nature;
  let landscape = { enabled: true, weather: 'clear', night: false, water: 0, season: 'spring', twilight: false };

  function natureLayer(buffer, high, low, offset, out) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const highpass = context.createBiquadFilter();
    const lowpass = context.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = high;
    lowpass.type = 'lowpass';
    lowpass.frequency.value = low;
    lowpass.Q.value = .48;
    const level = context.createGain();
    level.gain.value = 0;
    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(level);
    level.connect(out);
    source.start(0, offset);
    return { level: level.gain, cutoff: lowpass.frequency };
  }

  function breathe(param, rate, depth, type = 'sine') {
    const oscillator = context.createOscillator();
    const scale = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = rate;
    scale.gain.value = depth;
    oscillator.connect(scale);
    scale.connect(param);
    oscillator.start();
  }

  function beginNature() {
    const mix = context.createGain();
    mix.gain.value = 0;
    mix.connect(master);
    const detail = context.createGain();
    detail.gain.value = 0;
    detail.connect(mix);
    const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const wind = natureLayer(buffer, 95, 730, 0, mix);
    const rain = natureLayer(buffer, 390, 3100, .77, mix);
    const stream = natureLayer(buffer, 240, 1250, 1.94, mix);
    breathe(wind.cutoff, .16, 235);
    breathe(stream.cutoff, .44, 225);
    breathe(stream.cutoff, 1.31, 135);
    return { mix, detail, wind, rain, stream, nextDetail: Infinity };
  }

  function updateNature() {
    if (!nature || context.state === 'closed') return;
    const now = context.currentTime;
    const { enabled, weather, night, water, season, twilight } = landscape;
    const rain = weather === 'rain';
    nature.mix.gain.setTargetAtTime(enabled && !document.hidden ? 1 : 0, now, .24);
    nature.detail.gain.setTargetAtTime(enabled && (rain || night || season === 'summer' && twilight) ? 1 : 0, now, .16);
    nature.wind.level.setTargetAtTime(rain ? .013 : weather === 'fog' || night ? .097 : season === 'summer' ? .17 : .15, now, .64);
    nature.rain.level.setTargetAtTime(rain ? .16 : 0, now, .60);
    nature.stream.level.setTargetAtTime(water * (rain ? .105 : .16), now, .38);
  }

  function setNature(enabled, weather, night, water, season, twilight) {
    water = Math.round(water * 100) / 100;
    const sceneChanged = enabled !== landscape.enabled || weather !== landscape.weather || night !== landscape.night ||
      season !== landscape.season || twilight !== landscape.twilight;
    if (!sceneChanged && water === landscape.water) return;
    landscape = { enabled, weather, night, water, season, twilight };
    if (nature && sceneChanged) {
      nature.nextDetail = context.currentTime + (weather === 'rain' ? 2 : 10) + Math.random() * 6;
    }
    updateNature();
  }

  function natureDetails(now) {
    const { enabled, weather, night, season, twilight } = landscape;
    const rain = weather === 'rain';
    const summer = season === 'summer' && (night || twilight) && weather === 'clear';
    if (!enabled || (!rain && !night && !summer)) return;
    if (!Number.isFinite(nature.nextDetail)) nature.nextDetail = now + (rain ? 2 : 10) + Math.random() * 6;
    if (now < nature.nextDetail) return;
    nature.nextDetail = now + (rain ? 3 + Math.random() * 6 : summer ? 6 + Math.random() * 8 : 13 + Math.random() * 17);
    if (rain) {
      const note = 78 + Math.random() * 7;
      pluck(note, now + .03, .17, .021, 'bell', nature.detail, null, .010);
      pluck(note - 7, now + .043, .15, .008, 'bell', nature.detail, null, .017);
    } else {
      const chirps = summer ? 4 : Math.random() < .55 ? 2 : 3;
      for (let i = 0; i < chirps; i++) {
        const at = now + .03 + i * (summer ? .115 : .178);
        pluck(85 - i * .55, at, .13, .008, 'bell', nature.detail, null, .037);
        pluck(90 - i * .55, at + .018, .09, .0028, 'bell', nature.detail, null, .026);
      }
    }
  }

  function makeEcho(out, interval = .32, wet = .17, decay = .28) {
    const delay = context.createDelay(1);
    delay.delayTime.value = interval;
    const echoMix = context.createGain();
    echoMix.gain.value = wet;
    const feedback = context.createGain();
    feedback.gain.value = decay;
    delay.connect(echoMix);
    echoMix.connect(out);
    delay.connect(feedback);
    feedback.connect(delay);
    return delay;
  }

  function beginTrack(name, fade) {
    const now = context.currentTime;
    const output = context.createGain();
    output.gain.setValueAtTime(fade ? 0 : 1, now);
    if (fade) output.gain.setTargetAtTime(1, now, .14);
    output.connect(master);
    let input = output;
    let vinyl;
    if (Object.prototype.hasOwnProperty.call(GardenData.vinyl, name)) {
      const warm = context.createBiquadFilter();
      warm.type = 'lowpass';
      warm.Q.value = .45;
      warm.frequency.value = vinylTexture ? 2050 : 19000;
      warm.connect(output);
      input = warm;

      const surface = context.createBufferSource();
      surface.buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const samples = surface.buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      surface.loop = true;
      const texture = context.createGain();
      texture.gain.value = vinylTexture ? .002 : 0;
      surface.connect(texture);
      texture.connect(warm);
      surface.start();
      vinyl = { warm, surface, texture };
    }
    if (name === 'rock') {
      const drive = context.createWaveShaper();
      drive.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.7) * .73);
      drive.oversample = '2x';
      drive.connect(output);
      input = drive;
    }
    const room = scores[name].room;
    const echo = room ? makeEcho(vinyl ? input : output, ...room)
      : name === 'void' ? makeEcho(output) : name === 'folk' ? makeEcho(output, .19, .11, .20) : null;
    return { name, input, output, echo, vinyl, step: 0, next: now + .045 };
  }

  function fadeOut(song) {
    const now = context.currentTime;
    const gain = song.output.gain;
    if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
    else {
      const level = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(level, now);
    }
    gain.setTargetAtTime(0, now, .14);
    song.vinyl?.surface.stop(now + .98);
    window.setTimeout(() => {
      song.echo?.disconnect();
      if (song.input !== song.output) song.input.disconnect();
      song.output.disconnect();
    }, 980);
  }

  function initialize() {
    const oldContext = context;
    const step = music?.name === track ? music.step : 0;
    context = new Audio();
    if (oldContext && oldContext.state !== 'closed') oldContext.close().catch(() => {});
    noise = nylonWave = feltWave = null;
    lastAudioTime = context.currentTime;
    clockProgressedAt = performance.now();
    master = context.createGain();
    master.gain.value = muted ? 0 : outputLevel;
    master.connect(context.destination);
    eerieBus = context.createGain();
    eerieBus.gain.value = track === 'ensemble' ? 0 : 1;
    eerieBus.connect(master);
    cueEcho = makeEcho(eerieBus);
    nature = beginNature();
    updateNature();
    music = beginTrack(track, false);
    music.step = step;
    const started = context;
    started.addEventListener('statechange', () => {
      if (started === context && started.state === 'running') {
        clockProgressedAt = performance.now();
        startingUntil = 0;
        schedule();
      }
    });
    if (timer == null) timer = window.setInterval(schedule, 65);
  }

  function pluck(note, at, length, level, color, out, echo, attack) {
    const osc = context.createOscillator();
    const filter = context.createBiquadFilter();
    const volume = context.createGain();
    const bass = color === 'bass', nylon = color === 'nylon', felt = color === 'felt';
    if (nylon) {
      if (nylonWave == null) nylonWave = context.createPeriodicWave(new Float32Array(8),
        Float32Array.of(0, 1, .43, .25, .16, .065, .035, .021));
      osc.setPeriodicWave(nylonWave);
    } else if (felt) {
      if (feltWave == null) feltWave = context.createPeriodicWave(new Float32Array(5), Float32Array.of(0, 1, .29, .082, .018));
      osc.setPeriodicWave(feltWave);
    } else osc.type = color === 'bell' || bass ? 'sine' : 'triangle';
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    filter.type = 'lowpass';
    const cutoff = bass ? 310 : nylon ? 2350 : felt ? 1480 : color === 'rock' ? 2500 : color === 'accompaniment' ? 1260 : 1800;
    filter.frequency.setValueAtTime(cutoff, at);
    filter.frequency.exponentialRampToValueAtTime(cutoff * .33, at + length);
    volume.gain.setValueAtTime(.0001, at);
    volume.gain.exponentialRampToValueAtTime(level, at + (attack ?? (bass || felt ? .024 : nylon ? .007 : .014)));
    if (nylon && !attack) volume.gain.exponentialRampToValueAtTime(level * .36, at + length * .23);
    volume.gain.exponentialRampToValueAtTime(.0001, at + length);
    osc.connect(filter);
    filter.connect(volume);
    volume.connect(out);
    if (echo) volume.connect(echo);
    osc.start(at);
    osc.stop(at + length + .015);
  }

  function filteredNoise(at,out,{frequency,level,attack,release,offset=0,end=frequency,q=.8}) {
    if (!noise) {
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * .26), context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    const volume = context.createGain();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, at);
    filter.frequency.exponentialRampToValueAtTime(end, at+release);
    filter.Q.value = q;
    volume.gain.setValueAtTime(.0001, at);
    volume.gain.exponentialRampToValueAtTime(level, at+attack);
    volume.gain.exponentialRampToValueAtTime(.0001, at+release);
    source.connect(filter);
    filter.connect(volume);
    volume.connect(out);
    source.start(at,offset);
    source.stop(at+release+.012);
  }

  function brushBeat(at, box, out, strength = 1) {
    filteredNoise(at,out,{
      frequency:box?440:2380, level:(box?.032:.024)*strength, attack:.009,
      release:box?.16:.11, offset:box?.019:.047, q:box?.7:.8
    });
  }

  function ensembleBeat(score, bar, beat, at, out) {
    pluck(score.notes[bar][beat], at, .88, beat % 4 === 0 ? .077 : .057, 'folk', out);
    if (beat === 2 || beat === 5) {
      const [low, high] = score.accompaniment[bar];
      pluck(low, at + .024, .68, .035, 'accompaniment', out);
      pluck(high, at + .052, .57, .028, 'accompaniment', out);
    }
    if (beat % 4 === 0) pluck(score.roots[bar] - 12, at + .015, 1.04, .076, 'bass', out);
    if (beat % 2 === 0) brushBeat(at + .033, beat === 0 || beat === 4, out);
  }

  function courtyardBeat(bar, beat, at, out, echo) {
    const { bass, chord, melody } = courtyard[bar];
    if (beat === 0 || beat === 3) {
      pluck(beat === 0 ? bass : chord[0] - 12, at, beat === 0 ? 1.28 : .9,
        beat === 0 ? .11 : .074, 'nylon', out, echo);
    } else if (!(bar === 15 && beat > 3)) {
      const note = chord[beat === 1 || beat === 5 ? 1 : beat === 2 ? 2 : 0];
      pluck(note, at + .015, .8, beat === 2 ? .065 : .051, 'nylon', out, echo);
    }
    const lead = melody.find(([step]) => step === beat);
    if (lead) {
      const [, note, length] = lead;
      pluck(note, at + .021, .56 + length * .29, beat % 3 === 0 ? .129 : .112, 'nylon', out, echo);
    }
    if ((bar === 3 && beat === 4) || (bar === 11 && beat === 2) || (bar === 15 && beat === 0)) {
      pluck(bar === 3 ? 79 : bar === 11 ? 81 : 86, at + .04, 1.65, .031, 'bell', out, echo);
    }
  }

  function sceneBeat(score, bar, beat, at, out, echo) {
    const [bass, chord, melody] = score.bars[bar];
    const lastBar = bar === score.bars.length - 1;
    if (beat === 0 || (beat === score.secondBass && !lastBar)) {
      pluck(beat === 0 ? bass : chord[0] - 12, at, score.interval * 3.8,
        beat === 0 ? .104 : .065, 'nylon', out, echo);
    }
    const voice = score.pattern[beat];
    if (voice >= 0 && (!lastBar || beat < 4)) {
      pluck(chord[voice], at + .018, score.interval * 2.75, .045 + voice * .004, score.harmony, out, echo);
    }
    const lead = melody.find(([step]) => step === beat);
    if (lead) {
      const [, note, length] = lead;
      pluck(note, at + .029, .45 + length * score.interval * .83,
        beat === 0 ? .133 : .113, score.lead, out, echo);
    }
    if (score.bells && beat === score.steps - 2 && bar % 4 === 1) {
      pluck(chord[2] + 12, at + .06, 1.62, .028, 'bell', out, echo);
    }
    if (score.brushes && beat === 4 && !lastBar) brushBeat(at + .04, false, out, .26);
  }

  function schedule() {
    if (context?.state !== 'running' || muted || document.hidden) return;
    if (queuedCue) {
      const { cue, expiry } = queuedCue;
      queuedCue = null;
      if (performance.now() <= expiry) play(cue);
    }
    const now = context.currentTime;
    natureDetails(now);
    const song = music;
    const score = scores[song.name];
    const steps = score.steps || 8;
    const bars = score.bars?.length || score.notes.length;
    if (song.next < now) song.next = now + .045;
    while (song.next < now + .16) {
      const bar = Math.floor(song.step / steps) % bars;
      const beat = song.step % steps;
      if (song.name === 'ensemble') ensembleBeat(score, bar, beat, song.next, song.input);
      else if (song.name === 'folk') courtyardBeat(bar, beat, song.next, song.input, song.echo);
      else if (score.bars) sceneBeat(score, bar, beat, song.next, song.input, song.echo);
      else {
        const note = score.notes[bar][beat];
        const length = song.name === 'void' ? 1.8 : song.name === 'rock' ? .44 : 1.1;
        pluck(note, song.next, length, beat === 0 ? .095 : .055, song.name, song.input, song.echo);
        if (song.name === 'rock' && beat % 4 === 0) {
          pluck(note + 7, song.next + .026, .37, .062, song.name, song.input);
          pluck(note + 12, song.next + .043, .32, .047, song.name, song.input);
        }
      }
      const swing = song.name === 'blues' ? (beat % 2 ? .82 : 1.18) : 1;
      song.next += score.interval * swing;
      song.step++;
    }
  }

  function clockStalled(now) {
    const time = context.currentTime;
    if (time !== lastAudioTime) {
      lastAudioTime = time;
      clockProgressedAt = now;
    }
    return now - clockProgressedAt >= 900;
  }

  function status() {
    if (!Audio) return 'unsupported';
    if (muted) return 'muted';
    const now = performance.now();
    if (context?.state === 'running' && !clockStalled(now)) return 'playing';
    if (now < startingUntil) return 'starting';
    return attempted ? 'retry' : 'ready';
  }

  function wake(force = false) {
    if (!Audio || muted || document.hidden) return;
    const now = performance.now();
    attempted = true;
    try {
      const stalled = context?.state === 'running' && clockStalled(now);
      const interrupted = context?.state === 'interrupted' && now - lastResume >= 1000 && Number.isFinite(lastResume);
      if (!context || context.state === 'closed' || (force && (stalled || interrupted))) initialize();
      const active = context;
      if (active.state === 'running') { schedule(); return; }
      if (!force && now - lastResume < 350) return;
      lastResume = now;
      startingUntil = now + 1050;
      active.resume().then(() => {
        if (active === context && active.state === 'running') {
          clockProgressedAt = performance.now();
          startingUntil = 0;
          schedule();
        }
      }, () => {
        if (active === context && lastResume === now) startingUntil = 0;
      });
    } catch {
      startingUntil = 0;
    }
  }

  function setMuted(value) {
    muted = value;
    if (value) queuedCue = null;
    if (context && context.state !== 'closed') {
      master.gain.setTargetAtTime(value ? 0 : outputLevel, context.currentTime, .045);
    }
  }

  function setTrack(nextTrack) {
    if (!scores[nextTrack] || track === nextTrack) return;
    const lastTrack = track;
    track = nextTrack;
    if (nextTrack === 'ensemble') beforeEnsemble = music && { name: music.name, step: music.step };
    if (context && context.state !== 'closed') {
      eerieBus.gain.setTargetAtTime(nextTrack === 'ensemble' ? 0 : 1, context.currentTime, .032);
      fadeOut(music);
      music = beginTrack(nextTrack, true);
      if (lastTrack === 'ensemble' && beforeEnsemble?.name === nextTrack) music.step = beforeEnsemble.step;
    }
    if (lastTrack === 'ensemble') beforeEnsemble = null;
  }

  function setVinylTexture(enabled) {
    if (enabled === vinylTexture) return;
    vinylTexture = enabled;
    const vinyl = music?.vinyl;
    if (!vinyl || context.state === 'closed') return;
    vinyl.warm.frequency.setTargetAtTime(enabled ? 2050 : 19000, context.currentTime, .13);
    vinyl.texture.gain.setTargetAtTime(enabled ? .002 : 0, context.currentTime, .13);
  }

  const mealCues = ['meal-pie','meal-soup','meal-jam','meal-roast','meal-tea'];

  function playMeal(cue,at) {
    const tone=(note,delay,length,level,color)=>pluck(note,at+delay,length,level,color,master);
    const texture=(delay,frequency,end,level,attack,release)=>filteredNoise(at+delay,master,{frequency,end,level,attack,release});
    if (cue==='meal-pie') {
      texture(.74,2200,900,.034,.007,.080);
      texture(.82,1720,850,.023,.012,.094);
      texture(1.00,1420,720,.012,.014,.092);
      tone(74,1.12,.34,.024,'felt');
      tone(81,1.50,.40,.022,'bell');
    } else if (cue==='meal-soup') {
      texture(.53,570,930,.023,.056,.24);
      texture(.74,610,840,.015,.04,.21);
      texture(1.07,980,420,.024,.039,.21);
      tone(63,1.18,.21,.015,'felt');
      tone(79,1.40,.41,.018,'bell');
    } else if (cue==='meal-jam') {
      texture(.91,970,610,.013,.021,.13);
      [76,81,88,93].forEach((note,i)=>tone(note,.94+i*.055,.63-i*.075,.027-i*.004,'bell'));
    } else if (cue==='meal-roast') {
      texture(.59,1640,790,.025,.009,.12);
      [45,52,57].forEach((note,i)=>tone(note,.70+i*.022,.32,.031,'rock'));
      [45,57].forEach((note,i)=>tone(note,1.02+i*.028,.24,.026,'rock'));
      tone(64,1.28,.34,.016,'nylon');
    } else {
      texture(.98,760,400,.017,.05,.22);
      texture(1.58,470,380,.014,.085,.24);
      [76,83,88].forEach((note,i)=>tone(note,1.52+i*.15,.76-i*.08,.022-i*.003,'bell'));
    }
  }

  function play(cue) {
    if (!context || muted || document.hidden || (!cues[cue] && !mealCues.includes(cue))) return;
    if (context.state !== 'running') {
      if (performance.now() - lastResume < 350) queuedCue = { cue, expiry: performance.now() + 500 };
      return;
    }
    if (mealCues.includes(cue)) { playMeal(cue,context.currentTime+.025); return; }
    const eerie = cue === 'eerie';
    if (eerie && track === 'ensemble') return;
    if (cue.startsWith('midnight-')) {
      const start=context.currentTime+.04;
      const spacing={ 'midnight-drum':.57, 'midnight-tea':.36, 'midnight-record':.59, 'midnight-encore':1.15 }[cue];
      const cup=cue==='midnight-tea', reverse=cue==='midnight-record', encore=cue==='midnight-encore';
      if (cup) softBreeze(start);
      cues[cue].forEach((note,index)=>{
        const at=start+index*spacing+(cup?.24:0);
        if (cue==='midnight-drum') brushBeat(at,true,master,.36);
        pluck(note,at+(cue==='midnight-drum'?.065:0),encore?1.86:reverse?1.02:.78,
          cup?.017:.037,cup?'bell':'nylon',master,null,reverse?.32:undefined);
        if (encore && index%4===0) pluck(note-12,at,2.4,.026,'felt',master);
      });
      return;
    }
    if (cue.startsWith('trail-')) {
      const chime=cue==='trail-chime'||cue==='trail-metronome';
      const level=cue==='trail-metronome'?.022:chime?.034:.05;
      cues[cue].forEach((note,index)=>pluck(note,context.currentTime+.025+index*(chime?.15:.31),
        chime?.66:.53,level,chime?'bell':'nylon',master));
      return;
    }
    if (cue.startsWith('yard-')) {
      const at = context.currentTime + .025;
      if (cue === 'yard-drum') {
        const [first, second, bell] = cues[cue];
        brushBeat(at, true, master, .76);
        brushBeat(at + .13, true, master, .56);
        pluck(first, at, .19, .043, 'bass', master);
        pluck(second, at + .13, .17, .035, 'bass', master);
        pluck(bell, at + .28, .65, .034, 'bell', master, null, .021);
      } else if (cue === 'yard-umbrella') {
        cues[cue].forEach((note, i) => pluck(note, at + i * .047, .18, .014 - i * .004, 'bell', master, null, .014));
      } else if (cue === 'yard-wish') {
        cues[cue].forEach((note, i) => pluck(note, at + i * .125, 1.15, .04 - i * .005, 'bell', master, null, .018));
      } else {
        const chime = ['yard-chime','yard-snowman','yard-pinwheel'].includes(cue);
        cues[cue].forEach((note, i) => pluck(note, at + i * (chime ? .135 : .025),
          chime ? .94 - i * .09 : .43 + i * .13, chime ? .052 - i * .006 : .046 - i * .005,
          chime ? 'bell' : 'nylon', master, null, chime ? .020 : undefined));
      }
      return;
    }
    const soft = ['eat', 'sip', 'wave', 'bass', 'shutter'].includes(cue);
    cues[cue].forEach((note, index) => pluck(note, context.currentTime + .018 + index * .085,
      eerie ? .85 : .3 + index * .035, eerie ? .035 : soft ? .038 : .08,
      eerie ? 'void' : cue === 'bass' ? 'bass' : 'bell', eerie ? eerieBus : master, eerie ? cueEcho : null));
  }

  function softBreeze(at) {
    const source=context.createBufferSource();
    source.buffer=context.createBuffer(1,Math.ceil(context.sampleRate*.9),context.sampleRate);
    const samples=source.buffer.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    const filter=context.createBiquadFilter(), volume=context.createGain();
    filter.type='lowpass'; filter.frequency.value=680;
    volume.gain.setValueAtTime(.0001,at);
    volume.gain.linearRampToValueAtTime(.018,at+.25);
    volume.gain.linearRampToValueAtTime(.0001,at+.9);
    source.connect(filter);
    filter.connect(volume);
    volume.connect(master);
    source.start(at);
  }

  function returnToPage() {
    updateNature();
    if (!context || context.state === 'closed' || document.hidden || muted) return;
    clockProgressedAt = performance.now();
    wake();
  }

  document.addEventListener('visibilitychange', returnToPage);
  window.addEventListener('pageshow', returnToPage);
  window.addEventListener('pagehide', event => {
    if (!event.persisted && timer) {
      window.clearInterval(timer);
      timer = null;
    }
  });
  return { wake, setMuted, setTrack, setVinylTexture, setNature, play, status, themeTitle };
})();
