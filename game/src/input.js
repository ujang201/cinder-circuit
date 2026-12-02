// Cinder Circuit — keyboard and mouse input. Arrows/WASD drive, Space is the
// handbrake, P pauses, R restarts, M mutes; menus work with the mouse too.
(function (global) {
  'use strict';

  function makeInput() {
    var keys = {};
    var input = {
      up: false, down: false, left: false, right: false, handbrake: false,
      pressed: {}, // edge-triggered actions, consumed by the game each frame
    };

    var map = {
      ArrowUp: 'up', KeyW: 'up',
      ArrowDown: 'down', KeyS: 'down',
      ArrowLeft: 'left', KeyA: 'left',
      ArrowRight: 'right', KeyD: 'right',
      Space: 'handbrake',
    };

    function onKeyDown(e) {
      if (e.repeat) return;
      if (map[e.code]) {
        keys[map[e.code]] = true;
        input[map[e.code]] = true;
        e.preventDefault();
      }
      if (e.code === 'KeyP') input.pressed.pause = true;
      if (e.code === 'KeyR') input.pressed.restart = true;
      if (e.code === 'KeyM') input.pressed.mute = true;
      if (e.code === 'Enter' || e.code === 'Space') input.pressed.confirm = true;
    }

    function onKeyUp(e) {
      if (map[e.code]) {
        keys[map[e.code]] = false;
        input[map[e.code]] = false;
      }
    }

    function attach() {
      global.addEventListener('keydown', onKeyDown);
      global.addEventListener('keyup', onKeyUp);
    }

    function detach() {
      global.removeEventListener('keydown', onKeyDown);
      global.removeEventListener('keyup', onKeyUp);
    }

    function consumePressed() {
      var p = input.pressed;
      input.pressed = {};
      return p;
    }

    return {
      state: input,
      attach: attach,
      detach: detach,
      consumePressed: consumePressed,
      // Test / screenshot helper: pretend keys are held.
      setTestKeys: function (held) {
        var k;
        for (k in held) input[k] = !!held[k];
      },
    };
  }

  global.CinderInput = { makeInput: makeInput };
})(typeof window !== 'undefined' ? window : globalThis);
