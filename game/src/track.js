// Cinder Circuit — track geometry. The centreline is smoothed with a
// Catmull-Rom spline into dense samples; every race question (where am I on
// the track, am I off it, did I cross the line) is answered from samples.
(function (global) {
  'use strict';

  var cfg = global.CinderConfig.CONFIG;
  var raw = global.CinderConfig.TRACK_POINTS;

  function catmullRom(p0, p1, p2, p3, t) {
    var t2 = t * t;
    var t3 = t2 * t;
    return {
      x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
      y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
    };
  }

  // Dense samples around the closed loop, ~8 px apart.
  function buildSamples() {
    var pts = [];
    var n = raw.length;
    var i, j;
    for (i = 0; i < n; i++) {
      var p0 = raw[(i - 1 + n) % n];
      var p1 = raw[i];
      var p2 = raw[(i + 1) % n];
      var p3 = raw[(i + 2) % n];
      for (j = 0; j < 12; j++) {
        pts.push(catmullRom(p0, p1, p2, p3, j / 12));
      }
    }
    return pts;
  }

  var samples = buildSamples();
  var cum = [0];
  var totalLength = 0;
  (function () {
    var i;
    for (i = 1; i <= samples.length; i++) {
      var a = samples[i - 1];
      var b = samples[i % samples.length];
      totalLength += Math.hypot(b.x - a.x, b.y - a.y);
      cum.push(totalLength);
    }
  })();

  function sampleAt(progress) {
    var d = ((progress % 1) + 1) % 1 * totalLength;
    var lo = 0;
    var hi = cum.length - 1;
    while (lo < hi - 1) {
      var mid = (lo + hi) >> 1;
      if (cum[mid] <= d) lo = mid; else hi = mid;
    }
    var i0 = lo % samples.length;
    var i1 = (lo + 1) % samples.length;
    var segLen = cum[lo + 1] - cum[lo] || 1;
    var f = (d - cum[lo]) / segLen;
    var x = samples[i0].x + (samples[i1].x - samples[i0].x) * f;
    var y = samples[i0].y + (samples[i1].y - samples[i0].y) * f;
    var ang = Math.atan2(samples[i1].y - samples[i0].y, samples[i1].x - samples[i0].x);
    return { x: x, y: y, angle: ang };
  }

  // Nearest sample to a point; returns progress (0..1), distance, angle.
  function nearest(x, y) {
    var best = -1;
    var bestD = Infinity;
    var i;
    for (i = 0; i < samples.length; i++) {
      var dx = samples[i].x - x;
      var dy = samples[i].y - y;
      var d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
    var i1 = (best + 1) % samples.length;
    var ang = Math.atan2(samples[i1].y - samples[best].y, samples[i1].x - samples[best].x);
    return { progress: cum[best] / totalLength, dist: Math.sqrt(bestD), angle: ang, index: best };
  }

  function isOnTrack(x, y) {
    return nearest(x, y).dist <= cfg.trackWidth / 2;
  }

  function onBoostPad(x, y) {
    var pads = global.CinderConfig.BOOST_PADS;
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i];
      if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) return true;
    }
    return false;
  }

  // Start/finish sits on the main straight at progress 0 (sample 0 is the
  // first raw point, (300,1150)); the grid forms just behind it.
  var START = sampleAt(0);

  global.CinderTrack = {
    samples: samples,
    totalLength: totalLength,
    sampleAt: sampleAt,
    nearest: nearest,
    isOnTrack: isOnTrack,
    onBoostPad: onBoostPad,
    START: START,
    halfWidth: cfg.trackWidth / 2,
  };
})(typeof window !== 'undefined' ? window : globalThis);
