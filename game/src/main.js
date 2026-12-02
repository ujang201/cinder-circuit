// Cinder Circuit — bootstrap: canvas loop, camera, HUD wiring, menus and the
// debug handle the maker's play-tests drive through (window.CINDER).
(function (global) {
  'use strict';

  var cfg = global.CinderConfig.CONFIG;

  function $(id) { return document.getElementById(id); }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function boot() {
    var canvas = $('game-canvas');
    var ctx = canvas.getContext('2d');
    var minimap = $('minimap');
    var mmCtx = minimap.getContext('2d');
    var input = global.CinderInput.makeInput();
    input.attach();

    var api = global.CinderGame.makeGame();
    var game = api.game;

    var params = new URLSearchParams(global.location.search);
    var shot = params.get('shot');
    if (shot) api.applyShot(shot);

    var cam = { x: 0, y: 0 };
    var last = performance.now();

    function updateHud() {
      var p = api.playerCar();
      var state = game.state;
      $('hud-lap').textContent = 'LAP ' + Math.min(p.lap, cfg.totalLaps) + '/' + cfg.totalLaps;
      $('hud-speed').textContent = global.CinderCar.kmh(p) + ' km/h';
      $('hud-speedbar').style.width = clamp(Math.abs(p.speed) / cfg.boostMax * 100, 0, 100) + '%';
      $('hud-pos').textContent = 'P' + (p.position || 4) + '/4';
      $('hud-best').textContent = 'BEST ' + global.CinderGame.fmtTime(p.bestLapMs);
      $('hud-last').textContent = 'LAST ' + global.CinderGame.fmtTime(p.lastLapMs);
      $('hud-time').textContent = global.CinderGame.fmtTime(state === 'racing' || state === 'paused' || state === 'finished' ? game.raceMs : 0);
      $('hud-boost').style.visibility = p.boosting ? 'visible' : 'hidden';
      $('hud-offtrack').style.visibility = p.offTrack && state === 'racing' ? 'visible' : 'hidden';
      $('hud-pause').style.display = state === 'racing' ? 'block' : 'none';
      var showHud = state === 'racing' || state === 'paused' || state === 'countdown';
      $('hud').style.display = showHud ? 'block' : 'none';
      $('title-screen').style.display = state === 'title' ? 'flex' : 'none';
      $('howto').style.display = state === 'title' && game.showHowTo ? 'block' : 'none';
      $('pause-screen').style.display = state === 'paused' ? 'flex' : 'none';
      $('results-screen').style.display = state === 'finished' ? 'flex' : 'none';
      if (state === 'finished' && game.results) renderResults(game.results);
      if (showHud) global.CinderRender.drawMinimap(mmCtx, game, minimap);
    }

    function renderResults(r) {
      $('res-title').textContent = r.position === 1 ? 'YOU WIN THE HARBOUR GP!' : 'RACE FINISHED — P' + r.position + '/4';
      $('res-total').textContent = 'Total ' + global.CinderGame.fmtTime(r.totalMs);
      $('res-best').textContent = 'Best lap ' + global.CinderGame.fmtTime(r.bestLapMs);
      var rows = r.table.map(function (row, i) {
        return '<tr><td>' + (i + 1) + '</td><td><span class="dot" style="background:' + row.color + '"></span>' +
          row.name + '</td><td>' + row.best + '</td><td>' + row.total + '</td></tr>';
      }).join('');
      $('res-table').innerHTML = '<tr><th>#</th><th>Driver</th><th>Best</th><th>Total</th></tr>' + rows;
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var pressed = input.consumePressed();
      if (pressed.confirm && game.state === 'title') {
        game.showHowTo = false;
        api.startCountdown();
      }
      if (game.state === 'title' && pressed.pause) game.showHowTo = !game.showHowTo;
      api.update(dt, input.state, pressed);
      var p = api.playerCar();
      // Camera follows the player, clamped to the world.
      cam.x = clamp(p.x - cfg.viewWidth / 2, 0, cfg.worldWidth - cfg.viewWidth);
      cam.y = clamp(p.y - cfg.viewHeight / 2, 0, cfg.worldHeight - cfg.viewHeight);
      ctx.save();
      ctx.clearRect(0, 0, cfg.viewWidth, cfg.viewHeight);
      ctx.translate(-cam.x, -cam.y);
      global.CinderRender.drawWorld(ctx, game, cam);
      ctx.restore();
      global.CinderRender.drawLights(ctx, game);
      updateHud();
      requestAnimationFrame(frame);
    }

    // Menu buttons (mouse).
    $('btn-start').addEventListener('click', function () {
      game.sound.unlock();
      game.showHowTo = false;
      api.startCountdown();
    });
    $('btn-howto').addEventListener('click', function () {
      game.sound.unlock();
      game.sound.click();
      game.showHowTo = !game.showHowTo;
    });
    $('btn-restart').addEventListener('click', function () { api.startCountdown(); });
    $('btn-resume').addEventListener('click', function () { api.togglePause(); });
    $('btn-quit').addEventListener('click', function () {
      game.state = 'title';
      game.sound.update(0, false, false);
    });
    $('btn-again').addEventListener('click', function () { api.startCountdown(); });
    $('hud-pause').addEventListener('click', function () { api.togglePause(); });
    $('btn-mute').addEventListener('click', function () {
      game.sound.unlock();
      game.sound.setMuted(!game.sound.isMuted());
      $('btn-mute').textContent = game.sound.isMuted() ? 'SOUND: OFF (M)' : 'SOUND: ON (M)';
    });
    document.addEventListener('pointerdown', function () { game.sound.unlock(); }, { once: true });

    // Debug handle for the maker's automated play-tests.
    global.CINDER = {
      game: game,
      api: api,
      input: input,
      state: function () {
        var p = api.playerCar();
        return {
          state: game.state,
          lap: p.lap,
          speedKmh: global.CinderCar.kmh(p),
          position: p.position || 4,
          progress: p.progress,
          raceProgress: p.raceProgress,
          finished: p.finished,
          x: Math.round(p.x),
          y: Math.round(p.y),
        };
      },
      start: function () { api.startCountdown(); },
      setKeys: function (held) { input.setTestKeys(held); },
    };

    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
