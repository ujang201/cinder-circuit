// Cinder Circuit — car physics. One arcade model for player and AI alike:
// throttle/brake/reverse, speed-scaled steering, drift with tyre marks and
// smoke, gravel slowdown off the racing surface, boost pads, car collisions.
(function (global) {
  'use strict';

  var cfg = global.CinderConfig.CONFIG;
  var track = null; // bound lazily so file order never matters

  function trackApi() {
    if (!track) track = global.CinderTrack;
    return track;
  }

  function makeCar(driver, x, y, angle) {
    return {
      driver: driver,
      x: x, y: y, angle: angle,
      speed: 0,
      steer: 0,
      lap: 1,
      progress: 0,
      raceProgress: 0, // laps completed * 1 + progress, for positions
      checkpoints: 0, // quarter-lap gates passed this lap
      lastLapMs: 0,
      bestLapMs: 0,
      lapStartMs: 0,
      finished: false,
      finishMs: 0,
      drifting: false,
      boosting: false,
      offTrack: false,
      lapFlash: 0,
      color: driver.color,
    };
  }

  function updateCar(car, input, dt, nowMs) {
    var t = trackApi();
    var maxFwd = car.boosting ? cfg.boostMax : cfg.maxSpeed;
    if (input.up) car.speed += cfg.accel * dt;
    if (input.down) {
      if (car.speed > 30) car.speed -= cfg.brake * dt;
      else car.speed -= cfg.reverseAccel * dt;
    }
    if (input.handbrake) {
      car.speed -= Math.sign(car.speed) * cfg.brake * 0.9 * dt;
      if (Math.abs(car.speed) < 40) car.speed = 0;
    }
    if (!input.up && !input.down) car.speed -= Math.sign(car.speed) * cfg.drag * 160 * dt;
    if (Math.abs(car.speed) < 8 && !input.up && !input.down) car.speed = 0;

    var near = t.nearest(car.x, car.y);
    car.offTrack = near.dist > t.halfWidth;
    if (car.offTrack) {
      car.speed -= Math.sign(car.speed) * cfg.offTrackDrag * 160 * dt;
      if (Math.abs(car.speed) > cfg.offTrackMax) {
        car.speed = Math.sign(car.speed) * cfg.offTrackMax;
      }
    }
    car.boosting = t.onBoostPad(car.x, car.y);
    if (car.boosting && car.speed > 0) car.speed += cfg.boostAccel * dt;
    if (car.speed > maxFwd) car.speed = maxFwd;
    if (car.speed < -cfg.maxReverse) car.speed = -cfg.maxReverse;

    var speedFactor = Math.min(1, Math.abs(car.speed) / 260);
    var targetSteer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    var steerSpeed = input.handbrake ? 5.5 : 4.0;
    car.steer += (targetSteer - car.steer) * Math.min(1, steerSpeed * dt);
    var turn = car.steer * cfg.steerRate * speedFactor * (car.speed >= 0 ? 1 : -1);
    car.angle += turn * dt;

    // Drift: hard steering at speed slides the car sideways a little.
    var driftAmt = Math.abs(car.steer) * speedFactor;
    car.drifting = input.handbrake || (driftAmt > 0.82 && Math.abs(car.speed) > 300);
    var vx = Math.cos(car.angle) * car.speed;
    var vy = Math.sin(car.angle) * car.speed;
    if (car.drifting) {
      var slide = (car.steer > 0 ? 1 : -1) * Math.abs(car.speed) * 0.22;
      vx += -Math.sin(car.angle) * slide;
      vy += Math.cos(car.angle) * slide;
    }
    car.x += vx * dt;
    car.y += vy * dt;
    // Keep cars inside the world.
    car.x = Math.max(24, Math.min(cfg.worldWidth - 24, car.x));
    car.y = Math.max(24, Math.min(cfg.worldHeight - 24, car.y));

    // Lap progress: nearest sample, unwrapped across the start line.
    var prev = car.progress;
    var p = t.nearest(car.x, car.y).progress;
    if (prev > 0.9 && p < 0.1) {
      // Crossed the start/finish line forward.
      if (car.checkpoints >= 3) {
        var lapMs = nowMs - car.lapStartMs;
        car.lastLapMs = lapMs;
        if (!car.bestLapMs || lapMs < car.bestLapMs) car.bestLapMs = lapMs;
        car.lapStartMs = nowMs;
        car.lap += 1;
        car.lapFlash = 1;
        car.checkpoints = 0;
        if (car.lap > cfg.totalLaps) {
          car.finished = true;
          car.finishMs = nowMs;
        }
      }
    } else if (prev < 0.1 && p > 0.9) {
      // Crossed backwards: ignore.
    }
    car.progress = p;
    // Quarter-lap checkpoints gate the lap so cutting the line is not enough.
    var gate = Math.floor(p * 4);
    if (gate === (car.checkpoints + 1) % 4 && car.checkpoints < 3) car.checkpoints += 1;
    if (car.checkpoints === 3 && p < 0.25) car.checkpoints = 3;
    car.raceProgress = (Math.min(car.lap, cfg.totalLaps + 1) - 1) + p;
    if (car.finished) car.raceProgress = cfg.totalLaps + 1;
    if (car.lapFlash > 0) car.lapFlash = Math.max(0, car.lapFlash - dt * 1.4);
  }

  // Simple circle push-apart between two cars; both lose a little speed.
  function collideCars(a, b) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var d = Math.hypot(dx, dy);
    var min = 44;
    if (d === 0 || d >= min) return;
    var push = (min - d) / 2;
    var nx = dx / d;
    var ny = dy / d;
    a.x -= nx * push; a.y -= ny * push;
    b.x += nx * push; b.y += ny * push;
    var avg = (a.speed + b.speed) / 2;
    a.speed = avg * 0.92;
    b.speed = avg * 0.92;
  }

  function kmh(car) {
    return Math.round(Math.abs(car.speed) * cfg.kmhPerPx);
  }

  global.CinderCar = {
    makeCar: makeCar,
    updateCar: updateCar,
    collideCars: collideCars,
    kmh: kmh,
  };
})(typeof window !== 'undefined' ? window : globalThis);
