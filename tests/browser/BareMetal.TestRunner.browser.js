BareMetal.TestRunner.installGlobals();

describe('BareMetal.TestRunner', function () {
  async function withRunner(register) {
    var frame = document.createElement('iframe');
    document.body.appendChild(frame);
    try {
      var script = frame.contentDocument.createElement('script');
      script.src = new URL('src/BareMetal.TestRunner.js', location.href).href;
      await new Promise(function (resolve, reject) {
        script.onload = resolve;
        script.onerror = reject;
        frame.contentDocument.head.appendChild(script);
      });
      var runner = frame.contentWindow.BareMetal.TestRunner;
      register(runner, frame.contentWindow);
      return await runner.run({ reporter: {} });
    } finally {
      frame.remove();
    }
  }

  it('loads', function () {
    expect(BareMetal.TestRunner).toBeTruthy();
  });

  it('each test body runs once per page', function () {
    window.__bmOnce = (window.__bmOnce || 0) + 1;
    expect(window.__bmOnce).toBe(1);
  });

  it('skips nested suites and runs all tests in an only suite', async function () {
    var skipRan = false;
    var skipped = await withRunner(function (T) {
      T.describe.skip('disabled', function () {
        T.describe('nested', function () {
          T.it('does not execute', function () { skipRan = true; });
        });
      });
    });
    expect(skipRan).toBe(false);
    expect(skipped.skipped).toBe(1);

    var selectedRan = [];
    var selected = await withRunner(function (T) {
      T.describe.only('selected', function () {
        T.describe('nested', function () {
          T.it('first', function () { selectedRan.push('first'); });
          T.it('second', function () { selectedRan.push('second'); });
        });
      });
      T.describe('other', function () {
        T.it('not selected', function () { selectedRan.push('other'); });
      });
    });
    expect(selectedRan).toEqual(['first', 'second']);
    expect(selected.passed).toBe(2);
    expect(selected.skipped).toBe(1);
  });

  it('reports afterAll failures and compares Maps, Sets, and composed matchers', async function () {
    var result = await withRunner(function (T) {
      T.describe('teardown', function () {
        T.it('passes', function () {});
        T.afterAll(function () { throw new Error('cleanup failed'); });
      });
    });
    expect(result.passed).toBe(1);
    expect(result.failed).toBe(1);
    expect(function () {
      expect(new Map([['a', 1]])).toEqual(new Map([['a', 2]]));
    }).toThrow('equal');
    expect(function () {
      expect(new Set([1])).toEqual(new Set([2]));
    }).toThrow('equal');
    expect(function () {
      expect(new Error('first')).toEqual(new Error('second'));
    }).toThrow('equal');
    expect({
      user: { name: 'Ada', roles: ['admin', 'editor'] },
      note: 'verified profile'
    }).toEqual(expect.objectContaining({
      user: expect.objectContaining({
        name: expect.stringMatching(/^A/),
        roles: expect.arrayContaining([expect.stringContaining('admin')])
      }),
      note: expect.not.stringContaining('unverified')
    }));
    expect({ name: 'Ada' }).toEqual(expect.not.objectContaining({ name: 'Grace' }));
  });

  it('supports callback async tests and promise matcher composition', async function () {
    var callbackResult = await withRunner(function (T, win) {
      T.it('waits for done', function (done) {
        win.setTimeout(function () { done(); }, 0);
      });
      T.it('propagates callback errors', function (done) {
        done(new Error('callback failed'));
      });
      T.it('rejects mixed callback and promise tests', function (done) {
        done();
        return Promise.resolve();
      });
    });
    expect(callbackResult.passed).toBe(1);
    expect(callbackResult.failed).toBe(2);

    var assertions = BareMetal.TestRunner.expect;
    await assertions(Promise.resolve({ id: 7, tags: ['fast', 'safe'] })).resolves.toEqual(
      assertions.objectContaining({ id: 7, tags: assertions.arrayContaining(['safe']) })
    );
    await assertions(Promise.reject(new TypeError('bad input'))).rejects.toThrow(TypeError);
    await assertions(Promise.resolve(3)).resolves.not.toBe(4);
    await assertions(Promise.reject(new Error('expected'))).rejects.not.toThrow('missing');
  });

  it('provides queued mocks, call results, spies and restoration helpers', async function () {
    var T = BareMetal.TestRunner;
    var spy = T.mock.fn(function (value) { return value * 2; })
      .mockReturnValueOnce(9)
      .mockImplementationOnce(function (value) { return value + 1; });
    expect(spy(3)).toBe(9);
    expect(spy(4)).toBe(5);
    expect(spy(5)).toBe(10);
    expect(spy).toHaveBeenCalledTimes(3);
    expect(spy).toHaveBeenLastCalledWith(5);
    expect(spy).toHaveReturnedTimes(3);
    expect(spy).toHaveReturnedWith(9);
    expect(spy.mock.results[1]).toEqual({ type: 'return', value: 5 });

    var original = { value: 4, read: function () { return this.value; } };
    var method = original.read;
    T.mock.spyOn(original, 'read').mockReturnValue(8);
    expect(original.read()).toBe(8);
    T.mock.restoreAllMocks();
    expect(original.read).toBe(method);
    expect(original.read()).toBe(4);

    var asyncMock = T.mock.fn().mockResolvedValueOnce('ready').mockRejectedValueOnce(new Error('offline'));
    await expect(asyncMock()).resolves.toBe('ready');
    await expect(asyncMock()).rejects.toThrow('offline');
    T.mock.resetAllMocks();
    expect(asyncMock).not.toHaveBeenCalled();
    expect(asyncMock()).toBeUndefined();
  });

  it('implements fake timers and restores native timers', async function () {
    var T = BareMetal.TestRunner;
    var win = window;
    var nativeSetTimeout = win.setTimeout;
    T.mock.useFakeTimers(1000);
    try {
      var fired = [];
      win.setTimeout(function () { fired.push('timeout'); }, 20);
      var interval = win.setInterval(function () { fired.push('interval'); }, 10);
      expect(T.mock.getTimerCount()).toBe(2);
      T.mock.advanceTimersByTime(20);
      expect(fired).toEqual(['interval', 'timeout', 'interval']);
      expect(T.mock.now()).toBe(1020);
      expect(new Date().getTime()).toBe(1020);
      win.setTimeout(function () { fired.push('pending'); }, 50);
      T.mock.runOnlyPendingTimers();
      expect(fired).toEqual(['interval', 'timeout', 'interval', 'interval', 'pending']);
      win.clearInterval(interval);
      T.mock.clearAllTimers();
      expect(T.mock.getTimerCount()).toBe(0);
    } finally {
      T.mock.useRealTimers();
    }
    expect(win.setTimeout).toBe(nativeSetTimeout);
  });
});
