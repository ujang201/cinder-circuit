// Cinder Circuit — configuration: world size, track centreline, drivers, tuning.
// All numbers are original to this game; the track is a harbour loop drawn for
// a sunset grand prix: long start/finish straight, a hairpin, an S-curve.
(function (global) {
  'use strict';

  var CONFIG = {
    worldWidth: 2000,
    worldHeight: 1400,
    viewWidth: 960,
    viewHeight: 720,
    trackWidth: 116,
    totalLaps: 3,
    seed: 20261203,
    kmhPerPx: 0.52,
    // Car physics (arcade, px units).
    accel: 430,
    brake: 700,
    reverseAccel: 260,
    maxSpeed: 540,
    maxReverse: 140,
    drag: 0.55,
    offTrackDrag: 2.4,
    offTrackMax: 190,
    steerRate: 2.6,
    grip: 6.5,
    driftThreshold: 1.9,
    boostAccel: 620,
    boostMax: 660,
    // Start line sits on the main straight; cars face +x there.
    startPoint: { x: 420, y: 1150 },
    startAngle: 0,
  };

  // Track centreline, clockwise, starting on the main straight. The loop is
  // asymmetric on purpose: hairpin at the east end, S-curve across the north.
  var TRACK_POINTS = [
    { x: 300, y: 1150 }, { x: 700, y: 1150 }, { x: 1100, y: 1150 },
    { x: 1500, y: 1150 }, { x: 1700, y: 1120 }, { x: 1820, y: 1020 },
    { x: 1850, y: 900 }, { x: 1800, y: 800 }, { x: 1680, y: 745 },
    { x: 1520, y: 715 }, { x: 1380, y: 780 }, { x: 1240, y: 720 },
    { x: 1080, y: 790 }, { x: 940, y: 720 }, { x: 780, y: 660 },
    { x: 600, y: 680 }, { x: 460, y: 770 }, { x: 360, y: 900 },
    { x: 300, y: 1030 },
  ];

  // Boost pads on the main straight (world rects, axis aligned).
  var BOOST_PADS = [
    { x: 980, y: 1108, w: 150, h: 84 },
    { x: 1300, y: 1108, w: 150, h: 84 },
  ];

  // The four drivers. The player is ember-red; rivals are teal, gold, violet.
  var DRIVERS = [
    { name: 'YOU', color: '#ff4a2d', dark: '#b81f0e', number: '7', isPlayer: true, skill: 1.0 },
    { name: 'MARINA', color: '#19c2b8', dark: '#0a7a74', number: '12', isPlayer: false, skill: 0.985 },
    { name: 'DOCK', color: '#f5b81d', dark: '#a67c05', number: '33', isPlayer: false, skill: 0.965 },
    { name: 'VESPER', color: '#9b5cff', dark: '#5f2ea8', number: '88', isPlayer: false, skill: 0.945 },
  ];

  // Scenery placed once, deterministically, around (never on) the track.
  var CONTAINERS = [
    { x: 520, y: 300, w: 120, h: 44, c: '#c94f2e', a: 0.1 },
    { x: 700, y: 280, w: 120, h: 44, c: '#2e7fc9', a: -0.08 },
    { x: 900, y: 300, w: 120, h: 44, c: '#3fae5a', a: 0.05 },
    { x: 1150, y: 290, w: 120, h: 44, c: '#c9a12e', a: -0.05 },
    { x: 1450, y: 330, w: 120, h: 44, c: '#8a4fc9', a: 0.12 },
    { x: 150, y: 500, w: 44, h: 120, c: '#2e7fc9', a: 0.06 },
    { x: 1650, y: 420, w: 44, h: 120, c: '#c94f2e', a: -0.06 },
    { x: 620, y: 950, w: 120, h: 44, c: '#3fae5a', a: 0.08 },
    { x: 820, y: 980, w: 120, h: 44, c: '#c9a12e', a: -0.04 },
    { x: 1150, y: 980, w: 120, h: 44, c: '#2e7fc9', a: 0.03 },
    { x: 1450, y: 950, w: 120, h: 44, c: '#c94f2e', a: -0.07 },
    { x: 1500, y: 1250, w: 120, h: 44, c: '#3fae5a', a: 0.05 },
    { x: 800, y: 1280, w: 120, h: 44, c: '#8a4fc9', a: -0.05 },
  ];

  var CRANES = [
    { x: 250, y: 420, h: 260, reach: 190 },
    { x: 1750, y: 330, h: 280, reach: 210 },
    { x: 950, y: 180, h: 240, reach: 170 },
  ];

  var DOCK_LIGHTS = [];
  (function () {
    var i;
    for (i = 0; i < 26; i++) {
      DOCK_LIGHTS.push({ x: 120 + i * 72, y: 60 + (i % 3) * 26 });
    }
    for (i = 0; i < 14; i++) {
      DOCK_LIGHTS.push({ x: 60 + (i % 2) * 40, y: 300 + i * 70 });
    }
  })();

  global.CinderConfig = {
    CONFIG: CONFIG,
    TRACK_POINTS: TRACK_POINTS,
    BOOST_PADS: BOOST_PADS,
    DRIVERS: DRIVERS,
    CONTAINERS: CONTAINERS,
    CRANES: CRANES,
    DOCK_LIGHTS: DOCK_LIGHTS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
