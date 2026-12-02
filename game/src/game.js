// Cinder Circuit — game state: title, countdown, racing, paused, finished.
// Owns the cars, the clock, lap timing, positions, particles and the
// screenshot scenes (?shot=start|play|overtake|finish) the maker drives with.
(function (global) {
  'use strict';

  var cfg = global.CinderConfig.CONFIG;

  function fmtTime(ms) {
    if (!ms) return '--:--.---';
    var total = Math.floor(ms / 1000);
    var m = Math.floor(total / 60);
    var s = total % 60;
    var frac = Math.floor(ms % 1000);
    return m + ':' + String(s).padStart(2, '0') + '.' + String(frac).padStart(3, '0');
  }

  function gridSpot(i) {
    // Two-by-two grid behind the start line, player at the back (P4).
    var t = global.CinderTrack;
    var s = t.START;
    var col = i % 2;
    var row = Math.floor(i / 2);
    var back = 46 + row * 52;
    var across = (col === 0 ? -34 : 34);
    var nx = -Math.sin(s.angle);
    var ny = Math.cos(s.angle);
    return {
      x: s.x - Math.cos(s.angle) * back + nx * across,
      y: s.y - Math.sin(s.angle) * back + ny * across,
      angle: s.angle,
    };
  }

  function makeGame() {
    var rng = global.CinderRandom.makeRng(cfg.seed);
    var drivers = global.CinderConfig.DRIVERS;
    var game = {
      state: 'title',
      timeMs: 0,
      raceMs: 0,
      raceStartMs: 0,
      countdownMs: 0,
      countdownLights: 0,
      cars: [],
      ais: [],
      tyreMarks: [],
      smoke: [],
      sound: global.CinderAudio.makeSoundEngine(),
      showHowTo: false,
      results: null,
      shot: null,
      frozen: false, // staged screenshot scene: render the state, run no physics
      positions: [],
      _lastTick: 0,
      _lapNoted: {},
    };

    function resetCars() {
      game.cars = [];
      game.ais = [];
      // Player starts last so every race is a fight forward.
      var order = [drivers[1], drivers[2], drivers[3], drivers[0]];
      for (var i = 0; i < order.length; i++) {
        var spot = gridSpot(i);
        var car = global.CinderCar.makeCar(order[i], spot.x, spot.y, spot.angle);
        car.lapStartMs = 0;
        game.cars.push(car);
        if (!order[i].isPlayer) {
          game.ais.push({ car: car, ai: global.CinderAi.makeAiDriver(order[i], rng) });
        }
      }
      game.tyreMarks = [];
      game.smoke = [];
      game.results = null;
      game._lapNoted = {};
    }

    function playerCar() {
      for (var i = 0; i < game.cars.length; i++) {
        if (game.cars[i].driver.isPlayer) return game.cars[i];
      }
      return game.cars[0];
    }

    function computePositions() {
      var sorted = game.cars.slice().sort(function (a, b) {
        if (a.finished && b.finished) return a.finishMs - b.finishMs;
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.raceProgress - a.raceProgress;
      });
      game.positions = sorted;
      for (var i = 0; i < sorted.length; i++) {
        sorted[i].position = i + 1;
      }
      return sorted;
    }

    function startCountdown() {
      resetCars();
      game.state = 'countdown';
      game.countdownMs = 0;
      game.countdownLights = 0;
      game.raceMs = 0;
      game.sound.unlock();
      game.sound.click();
    }

    function startRace() {
      game.state = 'racing';
      game.raceStartMs = game.timeMs;
      var i;
      for (i = 0; i < game.cars.length; i++) game.cars[i].lapStartMs = game.timeMs;
      game.sound.chime();
    }

    function finishRace() {
      game.state = 'finished';
      var sorted = computePositions();
      var p = playerCar();
      game.results = {
        position: p.position,
        totalMs: p.finishMs - game.raceStartMs,
        bestLapMs: p.bestLapMs,
        lastLapMs: p.lastLapMs,
        table: sorted.map(function (c) {
          return {
            name: c.driver.name,
            color: c.color,
            laps: Math.min(c.lap, cfg.totalLaps),
            best: fmtTime(c.bestLapMs),
            total: c.finished ? fmtTime(c.finishMs - game.raceStartMs) : '—',
          };
        }),
      };
      game.sound.fanfare();
    }

    function togglePause() {
      if (game.state === 'racing') game.state = 'paused';
      else if (game.state === 'paused') game.state = 'racing';
    }

    function update(dt, input, pressed) {
      game.timeMs += dt * 1000;
      if (pressed.mute) game.sound.setMuted(!game.sound.isMuted());
      if (pressed.restart && (game.state === 'racing' || game.state === 'paused' || game.state === 'finished')) {
        startCountdown();
        return;
      }
      if (pressed.pause) togglePause();

      if (game.state === 'countdown') {
        game.countdownMs += dt * 1000;
        var lit = Math.floor(game.countdownMs / 650);
        if (lit !== game.countdownLights) {
          game.countdownLights = lit;
          if (lit < 3) game.sound.click();
        }
        if (game.countdownMs >= 1950) startRace();
      }

      if (game.state === 'racing' && !game.frozen) {
        game.raceMs = game.timeMs - game.raceStartMs;
        var p = playerCar();
        var prevX = p.x;
        var prevY = p.y;
        global.CinderCar.updateCar(p, input, dt, game.timeMs);
        var i, j;
        // Drift marks + smoke from the player.
        if (p.drifting && Math.abs(p.speed) > 200) {
          game.tyreMarks.push({ x1: prevX, y1: prevY, x2: p.x, y2: p.y, life: 1 });
          if (game.smoke.length < 60 && Math.random() < 0.6) {
            game.smoke.push({ x: p.x, y: p.y, life: 1 });
          }
        }
        for (i = 0; i < game.ais.length; i++) {
          var entry = game.ais[i];
          var aiInput = global.CinderAi.aiDrive(entry.ai, entry.car, game.cars, dt);
          global.CinderCar.updateCar(entry.car, aiInput, dt, game.timeMs);
        }
        for (i = 0; i < game.cars.length; i++) {
          for (j = i + 1; j < game.cars.length; j++) {
            global.CinderCar.collideCars(game.cars[i], game.cars[j]);
          }
        }
        computePositions();
        // Lap chime for the player.
        if (p.lap > (game._lapNoted.lap || 1)) {
          game._lapNoted.lap = p.lap;
          game.sound.chime();
        }
        if (p.finished) finishRace();
        game.sound.update(p.speed, p.drifting, true);
      } else {
        game.sound.update(0, false, false);
      }

      // Fade particles.
      var k;
      for (k = game.tyreMarks.length - 1; k >= 0; k--) {
        game.tyreMarks[k].life -= dt * 0.12;
        if (game.tyreMarks[k].life <= 0) game.tyreMarks.splice(k, 1);
      }
      for (k = game.smoke.length - 1; k >= 0; k--) {
        game.smoke[k].life -= dt * 1.6;
        if (game.smoke[k].life <= 0) game.smoke.splice(k, 1);
      }
      if (game.tyreMarks.length > 400) game.tyreMarks.splice(0, game.tyreMarks.length - 400);
    }

    // ---- Screenshot scenes: deterministic staged states, rendered by the
    // game itself. ?shot=start|play|overtake|finish (seed fixed by config).
    function applyShot(shot) {
      game.shot = shot;
      game.frozen = (shot === 'play' || shot === 'overtake');
      resetCars();
      var t = global.CinderTrack;
      if (shot === 'start') {
        game.state = 'title';
        game.countdownLights = 2;
        return;
      }
      if (shot === 'play') {
        // Mid-race on the S-curve, lap 2, player chasing the pack.
        game.state = 'racing';
        game.raceStartMs = game.timeMs - 52000;
        placeOnTrack(0, 0.565, 430); // player
        placeOnTrack(1, 0.585, 440);
        placeOnTrack(2, 0.575, 420);
        placeOnTrack(3, 0.60, 450);
        setLap(2, 52000);
        return;
      }
      if (shot === 'overtake') {
        // Side by side on the main straight, over the boost pads, lap 2.
        // Placed by explicit coordinates so the player sits on boost pad 1
        // (x 980-1130, y 1108-1192) with a rival right alongside.
        game.state = 'racing';
        game.raceStartMs = game.timeMs - 61000;
        placeAtXY(3, 1055, 1150, 0, 560); // YOU, on the pad, inside line
        placeAtXY(0, 1055, 1116, 0, 540); // MARINA alongside, outside line
        placeAtXY(1, 995, 1180, 0, 520); // DOCK just behind
        placeAtXY(2, 1125, 1182, 0, 500); // VESPER just ahead
        playerCar().boosting = true;
        setLap(2, 61000);
        return;
      }
      if (shot === 'finish') {
        // Player has just crossed the line: results panel up.
        game.state = 'racing';
        game.raceStartMs = game.timeMs - 168000;
        placeOnTrack(0, 0.002, 380);
        placeOnTrack(1, 0.985, 360);
        placeOnTrack(2, 0.97, 350);
        placeOnTrack(3, 0.96, 340);
        setLap(3, 168000);
        var p = playerCar();
        p.lapStartMs = game.timeMs - 54000;
        p.bestLapMs = 52400;
        p.lastLapMs = 54100;
        p.lap = 4;
        p.finished = true;
        p.finishMs = game.timeMs;
        finishRace();
        return;
      }
      function placeOnTrack(idx, progress, speed) {
        var car = game.cars[idx];
        var s = t.sampleAt(progress);
        var nx = -Math.sin(s.angle);
        var across = idx === 1 ? 30 : (idx === 2 ? -30 : (idx === 3 ? -10 : 0));
        car.x = s.x + nx * across;
        car.y = s.y + Math.cos(s.angle) * across;
        car.angle = s.angle;
        car.speed = speed;
        car.progress = progress;
      }
      function placeAtXY(idx, x, y, angle, speed) {
        var car = game.cars[idx];
        car.x = x;
        car.y = y;
        car.angle = angle;
        car.speed = speed;
        car.progress = t.nearest(x, y).progress;
      }
      function setLap(lap, raceMs) {
        for (var i = 0; i < game.cars.length; i++) {
          var c = game.cars[i];
          c.lap = lap;
          c.checkpoints = 3;
          c.lapStartMs = game.timeMs - 30000;
          c.bestLapMs = 51200 + i * 900;
          c.lastLapMs = 52800 + i * 700;
          c.raceProgress = (lap - 1) + c.progress;
        }
        game.raceMs = raceMs;
        computePositions();
      }
    }

    resetCars();
    return {
      game: game,
      playerCar: playerCar,
      computePositions: computePositions,
      startCountdown: startCountdown,
      startRace: startRace,
      togglePause: togglePause,
      update: update,
      applyShot: applyShot,
      fmtTime: fmtTime,
    };
  }

  global.CinderGame = { makeGame: makeGame, fmtTime: fmtTime };
})(typeof window !== 'undefined' ? window : globalThis);
