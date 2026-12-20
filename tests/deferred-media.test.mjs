import test from 'node:test';
import assert from 'node:assert/strict';
import { prefersLightweightMedia, scheduleAfterPageLoad } from '../src/lib/deferred-media.ts';

function mockBrowser(readyState, supportsIdle = true) {
  const listeners = new Map();
  const timers = new Map();
  const idleCallbacks = new Map();
  let nextId = 1;
  const window = {
    addEventListener: (name, callback) => listeners.set(name, callback),
    removeEventListener: (name, callback) => {
      if (listeners.get(name) === callback) listeners.delete(name);
    },
    setTimeout: (callback, delay) => {
      const id = nextId++;
      timers.set(id, { callback, delay });
      return id;
    },
    clearTimeout: (id) => timers.delete(id),
  };
  if (supportsIdle) {
    window.requestIdleCallback = (callback) => {
      const id = nextId++;
      idleCallbacks.set(id, callback);
      return id;
    };
    window.cancelIdleCallback = (id) => idleCallbacks.delete(id);
  }

  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  globalThis.window = window;
  globalThis.document = { readyState };

  return {
    load() {
      const callback = listeners.get('load');
      listeners.delete('load');
      callback?.();
    },
    timers,
    idleCallbacks,
    listeners,
    runTimers() {
      for (const [id, timer] of [...timers]) {
        timers.delete(id);
        timer.callback();
      }
    },
    runIdle() {
      for (const [id, callback] of [...idleCallbacks]) {
        idleCallbacks.delete(id);
        callback();
      }
    },
    restore() {
      if (previousWindow === undefined) delete globalThis.window;
      else globalThis.window = previousWindow;
      if (previousDocument === undefined) delete globalThis.document;
      else globalThis.document = previousDocument;
    },
  };
}

test('optional media is not scheduled until window load, then waits for delay and idle', () => {
  const browser = mockBrowser('loading');
  try {
    let calls = 0;
    const cancel = scheduleAfterPageLoad(() => calls++);
    assert.equal(browser.timers.size, 0);
    assert.equal(calls, 0);
    browser.load();
    assert.equal([...browser.timers.values()][0].delay, 750);
    browser.runTimers();
    assert.equal(calls, 0);
    browser.runIdle();
    assert.equal(calls, 1);
    cancel();
  } finally {
    browser.restore();
  }
});

test('optional work runs after the delay in browsers without requestIdleCallback', () => {
  const browser = mockBrowser('complete', false);
  try {
    let calls = 0;
    const cancel = scheduleAfterPageLoad(() => calls++);
    assert.equal(calls, 0);
    browser.runTimers();
    assert.equal(calls, 1);
    cancel();
  } finally {
    browser.restore();
  }
});

test('cleanup cancels waiting load listeners, timers and idle callbacks', () => {
  for (const step of ['load', 'timer', 'idle']) {
    const browser = mockBrowser(step === 'load' ? 'loading' : 'complete');
    try {
      const cancel = scheduleAfterPageLoad(() => assert.fail('cancelled work ran'));
      if (step === 'idle') browser.runTimers();
      cancel();
      browser.load();
      browser.runTimers();
      browser.runIdle();
      assert.equal(browser.listeners.size, 0);
      assert.equal(browser.timers.size, 0);
      assert.equal(browser.idleCallbacks.size, 0);
    } finally {
      browser.restore();
    }
  }
});

test('Save-Data and 2G use static visuals; normal and unknown networks keep motion', () => {
  for (const info of [{ saveData: true }, { effectiveType: '2g' }, { effectiveType: 'slow-2g' }]) {
    assert.equal(prefersLightweightMedia(info), true);
  }
  for (const info of [undefined, {}, { effectiveType: '3g' }, { effectiveType: '4g', saveData: false }]) {
    assert.equal(prefersLightweightMedia(info), false);
  }
});
