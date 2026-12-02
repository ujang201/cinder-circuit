// Cinder Circuit — AI drivers. Each rival chases a point ahead on the racing
// line, brakes for tight corners, and carries its own skill and jitter from
// the seeded RNG, with a small rubber-band so the field stays close.
(function (global) {
  'use strict';

  var track = null;
  function trackApi() {
    if (!track) track = global.CinderTrack;
    return track;
  }

  function makeAiDriver(driver, rng) {
    return {
      driver: driver,
      jitter: rng.range(-0.03, 0.03),
      skill: driver.skill,
      aggression: rng.range(0.9, 1.05),
      cornerMemory: 0,
    };
  }

  function angleDiff(a, b) {
    var d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  // Returns a keyboard-like input {up, down, left, right, handbrake} for car.
  function aiDrive(ai, car, cars, dt) {
    var t = trackApi();
    var lookAhead = 0.018 + Math.min(0.03, Math.abs(car.speed) * 0.00004);
    var target = t.sampleAt(car.progress + lookAhead + ai.jitter * 0.01);
    var desired = Math.atan2(target.y - car.y, target.x - car.x);
    var diff = angleDiff(desired, car.angle);

    // Corner ahead: sample further along and brake if the line bends hard.
    var far = t.sampleAt(car.progress + 0.06);
    var farAng = Math.atan2(far.y - car.y, far.x - car.x);
    var bend = Math.abs(angleDiff(farAng, car.angle));
    var targetSpeed = 560 * ai.skill * ai.aggression;
    if (bend > 0.55) targetSpeed = 300;
    else if (bend > 0.3) targetSpeed = 420;

    // Rubber-band: a rival far behind the player gains a little pace.
    var player = null;
    var i;
    for (i = 0; i < cars.length; i++) {
      if (cars[i].driver.isPlayer) player = cars[i];
    }
    if (player && !car.driver.isPlayer) {
      var gap = player.raceProgress - car.raceProgress;
      if (gap > 0.25) targetSpeed *= 1.07;
      else if (gap < -0.35) targetSpeed *= 0.96;
    }

    var input = { up: false, down: false, left: false, right: false, handbrake: false };
    if (car.speed < targetSpeed) input.up = true;
    else if (car.speed > targetSpeed + 40) input.down = true;
    if (diff > 0.12) input.right = true;
    else if (diff < -0.12) input.left = true;
    if (Math.abs(diff) > 0.9 && Math.abs(car.speed) > 320) input.handbrake = true;
    return input;
  }

  global.CinderAi = { makeAiDriver: makeAiDriver, aiDrive: aiDrive, angleDiff: angleDiff };
})(typeof window !== 'undefined' ? window : globalThis);
