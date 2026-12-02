// Cinder Circuit — WebAudio sounds only, no audio files: an engine hum that
// rises with speed, skid noise, a checkpoint chime and a finish fanfare.
(function (global) {
  'use strict';

  function makeSoundEngine() {
    var ctx = null;
    var engineOsc = null;
    var engineGain = null;
    var skidGain = null;
    var muted = false;
    var started = false;

    function ensure() {
      if (ctx) return true;
      try {
        var AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        engineOsc = ctx.createOscillator();
        engineOsc.type = 'sawtooth';
        engineOsc.frequency.value = 60;
        engineGain = ctx.createGain();
        engineGain.gain.value = 0;
        var filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 900;
        engineOsc.connect(filter);
        filter.connect(engineGain);
        engineGain.connect(ctx.destination);
        engineOsc.start();
        // Looping noise buffer for skids.
        var len = ctx.sampleRate;
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        var noise = ctx.createBufferSource();
        noise.buffer = buf;
        noise.loop = true;
        var band = ctx.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = 1400;
        skidGain = ctx.createGain();
        skidGain.gain.value = 0;
        noise.connect(band);
        band.connect(skidGain);
        skidGain.connect(ctx.destination);
        noise.start();
        started = true;
        return true;
      } catch (e) {
        return false;
      }
    }

    function unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    }

    function tone(freq, when, dur, type, vol) {
      if (!ctx || muted) return;
      var osc = ctx.createOscillator();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, ctx.currentTime + when);
      g.gain.linearRampToValueAtTime(vol || 0.12, ctx.currentTime + when + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(ctx.currentTime + when);
      osc.stop(ctx.currentTime + when + dur + 0.05);
    }

    return {
      unlock: unlock,
      setMuted: function (m) {
        muted = m;
        if (engineGain) engineGain.gain.value = 0;
        if (skidGain) skidGain.gain.value = 0;
      },
      isMuted: function () { return muted; },
      update: function (speed, drifting, racing) {
        if (!ctx || muted || !started) return;
        if (ctx.state === 'suspended') return;
        var s = Math.abs(speed) / 660;
        engineOsc.frequency.value = 55 + s * 220;
        engineGain.gain.value = racing ? 0.045 + s * 0.05 : 0.015;
        skidGain.gain.value = drifting ? 0.07 : 0;
      },
      chime: function () {
        tone(880, 0, 0.18, 'sine', 0.1);
        tone(1318, 0.09, 0.22, 'sine', 0.08);
      },
      fanfare: function () {
        var notes = [523, 659, 784, 1046, 784, 1046];
        for (var i = 0; i < notes.length; i++) tone(notes[i], i * 0.13, 0.3, 'triangle', 0.14);
      },
      click: function () { tone(660, 0, 0.07, 'square', 0.05); },
    };
  }

  global.CinderAudio = { makeSoundEngine: makeSoundEngine };
})(typeof window !== 'undefined' ? window : globalThis);
