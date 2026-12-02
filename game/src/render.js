// Cinder Circuit — all canvas drawing: the harbour at dusk, the track, the
// cars, tyre marks, smoke, boost pads, start lights and the minimap.
(function (global) {
  'use strict';

  var cfg = global.CinderConfig.CONFIG;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawWorld(ctx, game, cam) {
    var t = global.CinderTrack;
    var pts = t.samples;
    var W = cfg.worldWidth;
    var H = cfg.worldHeight;

    // Water: deep harbour blue with a slow shimmer.
    var water = ctx.createLinearGradient(0, 0, W, H);
    water.addColorStop(0, '#0a2a4d');
    water.addColorStop(0.5, '#0d3a63');
    water.addColorStop(1, '#082238');
    ctx.fillStyle = water;
    ctx.fillRect(cam.x - 60, cam.y - 60, cfg.viewWidth + 120, cfg.viewHeight + 120);

    // Land mass: a big rounded island holding the circuit.
    ctx.fillStyle = '#23262b';
    roundRect(ctx, 120, 120, W - 240, H - 240, 180);
    ctx.fill();

    // Sunset infield: ember gradient glowing inside the loop.
    var sun = ctx.createRadialGradient(1000, 800, 60, 1000, 800, 720);
    sun.addColorStop(0, '#ff9a3d');
    sun.addColorStop(0.45, '#e85d26');
    sun.addColorStop(1, 'rgba(232, 93, 38, 0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.ellipse(1000, 800, 700, 420, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sun disc low over the harbour.
    var disc = ctx.createRadialGradient(1000, 430, 8, 1000, 430, 120);
    disc.addColorStop(0, '#ffd98a');
    disc.addColorStop(0.6, '#ff8a3d');
    disc.addColorStop(1, 'rgba(255, 138, 61, 0)');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(1000, 430, 120, 0, Math.PI * 2);
    ctx.fill();

    // Dock lights along the north quay.
    var lights = global.CinderConfig.DOCK_LIGHTS;
    var i;
    for (i = 0; i < lights.length; i++) {
      var l = lights[i];
      var tw = 0.55 + 0.45 * Math.sin(game.timeMs / 500 + i);
      ctx.fillStyle = 'rgba(255, 214, 120, ' + tw.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(l.x, l.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shipping containers stacked around the circuit.
    var cons = global.CinderConfig.CONTAINERS;
    for (i = 0; i < cons.length; i++) {
      var c = cons[i];
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.a);
      ctx.fillStyle = c.c;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      var k;
      for (k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 22, -c.h / 2 + 4);
        ctx.lineTo(k * 22, c.h / 2 - 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Harbour cranes.
    var cranes = global.CinderConfig.CRANES;
    for (i = 0; i < cranes.length; i++) {
      var cr = cranes[i];
      ctx.strokeStyle = '#f5b81d';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cr.x, cr.y + cr.h);
      ctx.lineTo(cr.x, cr.y);
      ctx.lineTo(cr.x + cr.reach, cr.y + 26);
      ctx.moveTo(cr.x, cr.y);
      ctx.lineTo(cr.x - 60, cr.y + 30);
      ctx.stroke();
      ctx.strokeStyle = '#d18f0a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cr.x + cr.reach - 30, cr.y + 24);
      ctx.lineTo(cr.x + cr.reach - 30, cr.y + 90);
      ctx.stroke();
      ctx.fillStyle = '#333';
      ctx.fillRect(cr.x + cr.reach - 44, cr.y + 90, 28, 22);
    }

    drawTrack(ctx, game);
    drawBoostPads(ctx, game);
    drawStartLine(ctx, game);
    drawTyreMarks(ctx, game);
    drawSmoke(ctx, game);
    drawCars(ctx, game);
  }

  function tracePath(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  }

  function drawTrack(ctx, game) {
    var t = global.CinderTrack;
    var pts = t.samples;
    // Asphalt with a pale kerb edge.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    tracePath(ctx, pts);
    ctx.strokeStyle = '#e8e4da';
    ctx.lineWidth = cfg.trackWidth + 16;
    ctx.stroke();
    tracePath(ctx, pts);
    ctx.strokeStyle = '#3a3d44';
    ctx.lineWidth = cfg.trackWidth;
    ctx.stroke();
    // Centre dashes.
    tracePath(ctx, pts);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.setLineDash([26, 34]);
    ctx.stroke();
    ctx.setLineDash([]);
    // Red/white kerbs on the hairpin and the S-curve: short ticks along the
    // outer edge at two stretches of the loop.
    drawKerbs(ctx, pts, 0.30, 0.38);
    drawKerbs(ctx, pts, 0.52, 0.62);
  }

  function drawKerbs(ctx, pts, from, to) {
    var n = pts.length;
    var i0 = Math.floor(from * n);
    var i1 = Math.floor(to * n);
    for (var i = i0; i < i1; i += 2) {
      var p = pts[i];
      var q = pts[(i + 1) % n];
      var ang = Math.atan2(q.y - p.y, q.x - p.x);
      var nx = -Math.sin(ang);
      var ny = Math.cos(ang);
      var hw = cfg.trackWidth / 2 + 4;
      ctx.fillStyle = (Math.floor(i / 2) % 2 === 0) ? '#e23b2e' : '#f2ede2';
      ctx.fillRect(p.x + nx * hw - 7, p.y + ny * hw - 7, 14, 14);
    }
  }

  function drawBoostPads(ctx, game) {
    var pads = global.CinderConfig.BOOST_PADS;
    var pulse = 0.55 + 0.45 * Math.sin(game.timeMs / 240);
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i];
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.45 * pulse;
      ctx.fillStyle = '#ff7a1a';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffd23d';
      for (var k = 0; k < 3; k++) {
        var x = p.x + 18 + k * 48;
        ctx.beginPath();
        ctx.moveTo(x, p.y + 12);
        ctx.lineTo(x + 26, p.y + p.h / 2);
        ctx.lineTo(x, p.y + p.h - 12);
        ctx.lineTo(x + 12, p.y + p.h / 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawStartLine(ctx, game) {
    var t = global.CinderTrack;
    var s = t.START;
    var hw = cfg.trackWidth / 2;
    var nx = -Math.sin(s.angle);
    var ny = Math.cos(s.angle);
    var cols = 8;
    var rows = 2;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var along = -8 + r * 8;
        var across = -hw + (c + 0.5) * (cfg.trackWidth / cols);
        var x = s.x + Math.cos(s.angle) * along + nx * across;
        var y = s.y + Math.sin(s.angle) * along + ny * across;
        ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(s.angle);
        ctx.fillRect(-8, -(cfg.trackWidth / cols) / 2, 16, cfg.trackWidth / cols);
        ctx.restore();
      }
    }
  }

  function drawTyreMarks(ctx, game) {
    var marks = game.tyreMarks;
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      ctx.strokeStyle = 'rgba(12,12,14,' + (m.life * 0.5).toFixed(2) + ')';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(m.x1, m.y1);
      ctx.lineTo(m.x2, m.y2);
      ctx.stroke();
    }
  }

  function drawSmoke(ctx, game) {
    var puffs = game.smoke;
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      ctx.fillStyle = 'rgba(220,220,225,' + (p.life * 0.4).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6 + (1 - p.life) * 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCars(ctx, game) {
    var cars = game.cars;
    // Draw the last-place car first so the leader sits on top.
    var order = cars.slice().sort(function (a, b) { return b.raceProgress - a.raceProgress; });
    for (var i = 0; i < order.length; i++) drawCar(ctx, order[i]);
  }

  function drawCar(ctx, car) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(2, 4, 26, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wheels.
    ctx.fillStyle = '#141414';
    ctx.fillRect(-16, -17, 12, 7);
    ctx.fillRect(8, -17, 12, 7);
    ctx.fillRect(-16, 10, 12, 7);
    ctx.fillRect(8, 10, 12, 7);
    // Body: open-wheeler nose, cockpit, rear wing.
    ctx.fillStyle = car.driver.dark;
    ctx.fillRect(-26, -9, 52, 18);
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(12, -8);
    ctx.lineTo(-20, -8);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-20, 8);
    ctx.lineTo(12, 8);
    ctx.closePath();
    ctx.fill();
    // Rear wing.
    ctx.fillStyle = car.driver.dark;
    ctx.fillRect(-28, -13, 6, 26);
    // Cockpit + helmet.
    ctx.fillStyle = '#1b1e24';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    // Number on the nose.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(car.driver.number, 14, 0);
    // Boost flame.
    if (car.boosting) {
      ctx.fillStyle = 'rgba(255,150,40,0.9)';
      ctx.beginPath();
      ctx.moveTo(-30, -6);
      ctx.lineTo(-44, 0);
      ctx.lineTo(-30, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLights(ctx, game) {
    if (game.state !== 'countdown' && game.state !== 'title') return;
    var lights = game.countdownLights;
    var cx = cfg.viewWidth / 2;
    var top = 118;
    ctx.save();
    ctx.fillStyle = 'rgba(10,10,16,0.85)';
    roundRect(ctx, cx - 110, top - 16, 220, 52, 12);
    ctx.fill();
    for (var i = 0; i < 3; i++) {
      var on = lights > i;
      var go = game.state === 'countdown' && lights >= 3;
      ctx.fillStyle = go ? '#39d353' : (on ? '#ff2e1f' : '#3a1512');
      if (on || go) {
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 18;
      }
      ctx.beginPath();
      ctx.arc(cx - 64 + i * 64, top + 10, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.state === 'countdown' && lights >= 3 ? 'GO!' : 'CINDER CIRCUIT', cx, top + 52);
    ctx.restore();
  }

  function drawMinimap(ctx, game, mm) {
    var t = global.CinderTrack;
    var pts = t.samples;
    var sx = mm.width / cfg.worldWidth;
    var sy = mm.height / cfg.worldHeight;
    ctx.clearRect(0, 0, mm.width, mm.height);
    ctx.fillStyle = 'rgba(8, 12, 22, 0.72)';
    ctx.fillRect(0, 0, mm.width, mm.height);
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i].x * sx;
      var y = pts[i].y * sy;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = '#8b93a5';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#e8e4da';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Start line tick.
    var s = t.START;
    ctx.fillStyle = '#fff';
    ctx.fillRect(s.x * sx - 3, s.y * sy - 3, 6, 6);
    // Car dots, player ringed.
    var cars = game.cars;
    for (var j = 0; j < cars.length; j++) {
      var c = cars[j];
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(c.x * sx, c.y * sy, c.driver.isPlayer ? 5 : 4, 0, Math.PI * 2);
      ctx.fill();
      if (c.driver.isPlayer) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  global.CinderRender = {
    drawWorld: drawWorld,
    drawLights: drawLights,
    drawMinimap: drawMinimap,
    roundRect: roundRect,
  };
})(typeof window !== 'undefined' ? window : globalThis);
