// Cinder Circuit — seeded random numbers (mulberry32). One seed drives AI
// jitter and scenery so the same seed always builds the same race.
(function (global) {
  'use strict';

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRng(seed) {
    var next = mulberry32(seed);
    return {
      next: next,
      range: function (lo, hi) { return lo + (hi - lo) * next(); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
    };
  }

  global.CinderRandom = { mulberry32: mulberry32, makeRng: makeRng };
})(typeof window !== 'undefined' ? window : globalThis);
