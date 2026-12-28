var window = typeof globalThis !== 'undefined' ? (globalThis.window || globalThis) : this;
window.BareMetal = window.BareMetal || {};
var BareMetal = window.BareMetal;
BareMetal.TestRunner = (function () {
  'use strict';

  var g = typeof globalThis !== 'undefined' ? globalThis : window;
  var realSetTimeout = g.setTimeout;
  var realClearTimeout = g.clearTimeout;
  var realDateNow = Date.now.bind(Date);
  var root = makeSuite('', null);
  var cur = root;
  var registrationErrors = [];
  var runPromise = null;
  var runGeneration = 0;

  function makeSuite(name, parent) {
    return { name: name || '', parent: parent, suites: [], tests: [], ba: [], aa: [], be: [], ae: [] };
  }

  function noop() {}

  function push(arr, fn) {
    if (typeof fn === 'function') arr.push(fn);
  }

  function call(fn, ctx) {
    return Promise.resolve().then(function () {
      return typeof fn === 'function' ? fn.call(ctx) : undefined;
    });
  }

  function fail(msg) {
    var e = new Error(msg || 'Assertion failed');
    e.name = 'AssertionError';
    throw e;
  }

  function eq(a, b, s) {
    var ak;
    var bk;
    var i;
    var found;
    if (Object.is(a, b)) return true;
    if (b && b.$$asymmetric === 'not') return !eq(a, b.value, s);
    if (a instanceof WeakMap || b instanceof WeakMap || a instanceof WeakSet || b instanceof WeakSet ||
        a instanceof Promise || b instanceof Promise) return false;
    if (b && b.$$asymmetric === 'any') {
      if (a == null) return false;
      if (!b.ctor) return true;
      if (b.ctor === String) return typeof a === 'string';
      if (b.ctor === Number) return typeof a === 'number';
      if (b.ctor === Boolean) return typeof a === 'boolean';
      if (b.ctor === Function) return typeof a === 'function';
      if (b.ctor === Object) return typeof a === 'object';
      if (b.ctor === Array) return Array.isArray(a);
      return a instanceof b.ctor;
    }
    if (b && b.$$asymmetric === 'stringContaining') return typeof a === 'string' && a.indexOf(b.value) > -1;
    if (b && b.$$asymmetric === 'stringMatching') {
      if (typeof a !== 'string') return false;
      b.value.lastIndex = 0;
      return b.value.test(a);
    }
    if (b && b.$$asymmetric === 'arrayContaining') {
      if (!Array.isArray(a)) return false;
      return (b.value || []).every(function (item) {
        return a.some(function (el) { return eq(el, item, s); });
      });
    }
    if (b && b.$$asymmetric === 'objectContaining') {
      if (!a || typeof a !== 'object') return false;
      ak = Object.keys(b.value || {});
      for (i = 0; i < ak.length; i++) {
        if (!Object.prototype.hasOwnProperty.call(a, ak[i]) || !eq(a[ak[i]], b.value[ak[i]], s)) return false;
      }
      return true;
    }
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
    if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime());
    if (a instanceof RegExp && b instanceof RegExp) return a.source === b.source && a.flags === b.flags;
    if (a instanceof ArrayBuffer || b instanceof ArrayBuffer) {
      if (!(a instanceof ArrayBuffer) || !(b instanceof ArrayBuffer) || a.byteLength !== b.byteLength) return false;
      var leftBytes = new Uint8Array(a);
      var rightBytes = new Uint8Array(b);
      for (i = 0; i < leftBytes.length; i++) if (leftBytes[i] !== rightBytes[i]) return false;
      return true;
    }
    if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
      if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b) || a.constructor !== b.constructor || a.byteLength !== b.byteLength) return false;
      var leftView = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
      var rightView = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
      for (i = 0; i < leftView.length; i++) if (leftView[i] !== rightView[i]) return false;
      return true;
    }
    s = s || new WeakMap();
    if (s.has(a)) return s.get(a) === b;
    s.set(a, b);
    if (a instanceof Error || b instanceof Error) {
      if (!(a instanceof Error) || !(b instanceof Error) || a.name !== b.name ||
          a.message !== b.message || !eq(a.cause, b.cause, s)) return false;
    }
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (a instanceof Map || b instanceof Map) {
      if (!(a instanceof Map) || !(b instanceof Map) || a.size !== b.size) return false;
      var rightEntries = Array.from(b.entries());
      for (var entry of a.entries()) {
        found = -1;
        for (i = 0; i < rightEntries.length; i++) {
          if (eq(entry[0], rightEntries[i][0], s) && eq(entry[1], rightEntries[i][1], s)) { found = i; break; }
        }
        if (found < 0) return false;
        rightEntries.splice(found, 1);
      }
      return true;
    }
    if (a instanceof Set || b instanceof Set) {
      if (!(a instanceof Set) || !(b instanceof Set) || a.size !== b.size) return false;
      var rightValues = Array.from(b.values());
      for (var value of a.values()) {
        found = -1;
        for (i = 0; i < rightValues.length; i++) {
          if (eq(value, rightValues[i], s)) { found = i; break; }
        }
        if (found < 0) return false;
        rightValues.splice(found, 1);
      }
      return true;
    }
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      for (i = 0; i < a.length; i++) if (!eq(a[i], b[i], s)) return false;
      return true;
    }
    ak = Object.keys(a);
    bk = Object.keys(b);
    if (ak.length !== bk.length) return false;
    for (i = 0; i < ak.length; i++) {
      if (!Object.prototype.hasOwnProperty.call(b, ak[i]) || !eq(a[ak[i]], b[ak[i]], s)) return false;
    }
    return true;
  }

  function printable(v) {
    if (typeof v === 'string') return '"' + v + '"';
    try {
      return JSON.stringify(v);
    } catch (_) {
      return String(v);
    }
  }

  function chain(v) {
    var neg = false;
    var api = {
      get not() {
        neg = !neg;
        return api;
      },
      toBe: function (x) {
        done(Object.is(v, x), 'Expected ' + printable(v) + ' to' + (neg ? ' not' : '') + ' be ' + printable(x));
      },
      toEqual: function (x) {
        done(eq(v, x), 'Expected ' + printable(v) + ' to' + (neg ? ' not' : '') + ' equal ' + printable(x));
      },
      toBeTruthy: function () {
        done(!!v, 'Expected value to' + (neg ? ' not' : '') + ' be truthy');
      },
      toBeFalsy: function () {
        done(!v, 'Expected value to' + (neg ? ' not' : '') + ' be falsy');
      },
      toContain: function (x) {
        var ok = typeof v === 'string' ? v.indexOf(x) > -1 : Array.isArray(v) && v.some(function (item) { return eq(item, x); });
        done(ok, 'Expected ' + printable(v) + ' to' + (neg ? ' not' : '') + ' contain ' + printable(x));
      },
      toThrow: function (m) {
        var ok = false;
        var err;
        if (typeof v === 'function') {
          try {
            v();
          } catch (e) {
            err = e;
            if (!m) ok = true;
            else if (typeof m === 'function') ok = e instanceof m;
            else if (m instanceof RegExp) {
              m.lastIndex = 0;
              ok = m.test(String(e && e.message || e));
            }
            else ok = String(e && e.message || e).indexOf(m) > -1;
          }
        }
        done(ok, 'Expected function to' + (neg ? ' not' : '') + ' throw' + (m ? ' ' + printable(m) : ''));
        return err;
      },
      toBeInstanceOf: function (C) {
        done(typeof C === 'function' && v instanceof C, 'Expected value to' + (neg ? ' not' : '') + ' be instance of ' + (C && C.name || 'unknown'));
      },
      toBeGreaterThan: function (x) {
        done(v > x, 'Expected ' + printable(v) + ' to' + (neg ? ' not' : '') + ' be greater than ' + printable(x));
      },
      toBeGreaterThanOrEqual: function (x) {
        done(v >= x, 'Expected ' + printable(v) + ' to' + (neg ? ' not' : '') + ' be >= ' + printable(x));
      },
      toBeLessThan: function (x) {
        done(v < x, 'Expected ' + printable(v) + ' to' + (neg ? ' not' : '') + ' be less than ' + printable(x));
      },
      toBeLessThanOrEqual: function (x) {
        done(v <= x, 'Expected ' + printable(v) + ' to' + (neg ? ' not' : '') + ' be <= ' + printable(x));
      },
      toBeNull: function () {
        done(v === null, 'Expected value to' + (neg ? ' not' : '') + ' be null');
      },
      toBeUndefined: function () {
        done(v === undefined, 'Expected value to' + (neg ? ' not' : '') + ' be undefined');
      },
      toBeDefined: function () {
        done(v !== undefined, 'Expected value to' + (neg ? ' not' : '') + ' be defined');
      },
      toBeNaN: function () {
        done(Number.isNaN(v), 'Expected value to' + (neg ? ' not' : '') + ' be NaN');
      },
      toMatch: function (x) {
        if (x instanceof RegExp) x.lastIndex = 0;
        var ok = x instanceof RegExp ? x.test(v) : String(v).indexOf(x) > -1;
        done(ok, 'Expected ' + printable(v) + ' to' + (neg ? ' not' : '') + ' match ' + printable(x));
      },
      toHaveLength: function (x) {
        var len = v && v.length !== undefined ? v.length : -1;
        done(len === x, 'Expected length ' + len + ' to' + (neg ? ' not' : '') + ' be ' + x);
      },
      toHaveProperty: function (path, expected) {
        var parts = typeof path === 'string' ? path.split('.') : [path];
        var cur = v;
        var has = true;
        for (var i = 0; i < parts.length; i++) {
          if (cur == null || !Object.prototype.hasOwnProperty.call(cur, parts[i])) { has = false; break; }
          cur = cur[parts[i]];
        }
        var ok = has && (arguments.length < 2 || eq(cur, expected));
        done(ok, 'Expected object to' + (neg ? ' not' : '') + ' have property ' + printable(path) + (arguments.length >= 2 ? ' with value ' + printable(expected) : ''));
      },
      toBeCloseTo: function (x, digits) {
        var d = digits === undefined ? 2 : digits;
        var ok = Math.abs(v - x) < Math.pow(10, -d) / 2;
        done(ok, 'Expected ' + printable(v) + ' to' + (neg ? ' not' : '') + ' be close to ' + printable(x));
      },
      toHaveBeenCalled: function () {
        var c = v && v.calls;
        done(Array.isArray(c) && c.length > 0, 'Expected spy to' + (neg ? ' not' : '') + ' have been called');
      },
      toHaveBeenCalledTimes: function (n) {
        var c = v && v.calls ? v.calls.length : 0;
        done(c === n, 'Expected spy to' + (neg ? ' not' : '') + ' have been called ' + n + ' times, got ' + c);
      },
      toHaveBeenCalledWith: function () {
        var args = Array.prototype.slice.call(arguments);
        var c = v && v.calls || [];
        var ok = c.some(function (call) { return eq(call, args); });
        done(ok, 'Expected spy to' + (neg ? ' not' : '') + ' have been called with ' + printable(args));
      },
      toHaveBeenLastCalledWith: function () {
        var args = Array.prototype.slice.call(arguments);
        var c = v && v.calls || [];
        done(c.length > 0 && eq(c[c.length - 1], args), 'Expected spy to' + (neg ? ' not' : '') + ' have last been called with ' + printable(args));
      },
      toHaveReturned: function () {
        var results = v && v.mock && v.mock.results || [];
        done(results.some(function (result) { return result.type === 'return'; }), 'Expected spy to' + (neg ? ' not' : '') + ' have returned');
      },
      toHaveReturnedWith: function (expected) {
        var results = v && v.mock && v.mock.results || [];
        done(results.some(function (result) { return result.type === 'return' && eq(result.value, expected); }), 'Expected spy to' + (neg ? ' not' : '') + ' have returned ' + printable(expected));
      },
      toHaveReturnedTimes: function (count) {
        var results = v && v.mock && v.mock.results || [];
        done(results.filter(function (result) { return result.type === 'return'; }).length === count, 'Expected spy to' + (neg ? ' not' : '') + ' have returned ' + count + ' times');
      },
      toMatchObject: function (x) {
        function match(a, b) {
          if (b && b.$$asymmetric) return eq(a, b);
          if (typeof b !== 'object' || b === null) return eq(a, b);
          if (a == null || typeof a !== 'object') return false;
          var keys = Object.keys(b);
          var i;
          for (i = 0; i < keys.length; i++) {
            if (!Object.prototype.hasOwnProperty.call(a, keys[i]) || !match(a[keys[i]], b[keys[i]])) return false;
          }
          return true;
        }
        done(match(v, x), 'Expected ' + printable(v) + ' to' + (neg ? ' not' : '') + ' match object ' + printable(x));
      },
      get resolves() { return asyncChain(v, false, neg); },
      get rejects() { return asyncChain(v, true, neg); }
    };
    function done(ok, msg) {
      ok = neg ? !ok : ok;
      neg = false;
      if (!ok) fail(msg);
      return api;
    }

    function asyncChain(value, rejects, initialNeg) {
      var neg = initialNeg;
      var asyncApi = {};
      Object.defineProperty(asyncApi, 'not', {
        get: function () { neg = !neg; return asyncApi; }
      });
      var methods = [
        'toBe', 'toEqual', 'toBeTruthy', 'toBeFalsy', 'toContain', 'toThrow',
        'toBeInstanceOf', 'toBeGreaterThan', 'toBeGreaterThanOrEqual', 'toBeLessThan',
        'toBeLessThanOrEqual', 'toBeNull', 'toBeUndefined', 'toBeDefined', 'toBeNaN',
        'toMatch', 'toHaveLength', 'toHaveProperty', 'toBeCloseTo',
        'toHaveBeenCalled', 'toHaveBeenCalledTimes', 'toHaveBeenCalledWith',
        'toHaveBeenLastCalledWith', 'toHaveReturned', 'toHaveReturnedWith',
        'toHaveReturnedTimes', 'toMatchObject'
      ];
      methods.forEach(function (name) {
        asyncApi[name] = async function () {
          var args = arguments;
          var settled;
          var didReject = false;
          var assertionPassed = false;
          try { settled = await value; } catch (error) { settled = error; didReject = true; }
          var expectedSettlement = didReject === rejects;
          if (expectedSettlement) {
            if (rejects && name === 'toThrow') {
              var expected = args[0];
              var message = String(settled && settled.message || settled);
              if (expected instanceof RegExp) expected.lastIndex = 0;
              assertionPassed = expected === undefined ||
                (typeof expected === 'string' && message.indexOf(expected) > -1) ||
                (expected instanceof RegExp && expected.test(message)) ||
                (typeof expected === 'function' && settled instanceof expected);
            } else {
              try {
                var assertion = chain(settled);
                assertion[name].apply(assertion, args);
                assertionPassed = true;
              } catch (_) {
                assertionPassed = false;
              }
            }
          }
          var ok = expectedSettlement && (neg ? !assertionPassed : assertionPassed);
          var wasNegated = neg;
          neg = false;
          if (!ok) {
            fail(rejects
              ? 'Expected promise to' + (wasNegated ? ' not' : '') + ' reject as asserted'
              : 'Expected promise to' + (wasNegated ? ' not' : '') + ' resolve as asserted');
          }
        };
      });
      return asyncApi;
    }
    return api;
  }

  function addTest(name, fn, mode, timeout) {
    cur.tests.push({ name: name || 'test', fn: typeof fn === 'function' ? fn : noop, skip: mode === 'skip', only: mode === 'only', timeout: timeout === undefined ? 5000 : timeout });
  }

  function hasOnly(s) {
    if (s.skipped) return false;
    return s.only || s.tests.some(function (t) { return t.only; }) || s.suites.some(hasOnly);
  }

  function hasSelected(s, onlyMode) {
    if (s.skipped) return false;
    if (s.only) return true;
    return s.tests.some(function (t) { return onlyMode ? t.only : true; }) || s.suites.some(function (x) { return hasSelected(x, onlyMode); });
  }

  async function runHooks(list, ctx) {
    var i;
    for (i = 0; i < list.length; i++) await call(list[i], ctx);
  }

  var _opts = { grep: null, bail: false, slow: 75, retries: 0, reporter: null };

  function configure(opts) {
    if (opts) {
      if (opts.grep) _opts.grep = opts.grep instanceof RegExp ? opts.grep : new RegExp(opts.grep, 'i');
      if (opts.bail !== undefined) _opts.bail = !!opts.bail;
      if (opts.slow !== undefined) _opts.slow = opts.slow;
      if (opts.retries !== undefined) _opts.retries = opts.retries;
      if (opts.reporter !== undefined) _opts.reporter = opts.reporter;
    }
  }

  function matchGrep(name) {
    return !_opts.grep || _opts.grep.test(name);
  }

  function runBody(t, ctx) {
    if (t.fn.length === 0) return call(t.fn, ctx);
    return new Promise(function (resolve, reject) {
      var settled = false;
      var callbackCalled = false;
      var synchronous = true;
      var callbackError;
      function finish(error) {
        if (settled) return;
        settled = true;
        if (error) reject(error);
        else resolve();
      }
      function done(error) {
        if (callbackCalled || settled) return;
        callbackCalled = true;
        callbackError = error;
        if (!synchronous) finish(error);
      }
      try {
        var returned = t.fn.call(ctx, done);
        synchronous = false;
        if (returned && typeof returned.then === 'function') {
          Promise.resolve(returned).catch(noop);
          finish(new Error('A test cannot use both a done callback and return a promise'));
        } else if (callbackCalled) {
          finish(callbackError);
        }
      } catch (error) {
        synchronous = false;
        finish(error);
      }
    });
  }

  async function runTest(chainSuites, t, res, onlyMode) {
    var full = chainSuites.map(function (s) { return s.name; }).filter(Boolean).concat(t.name).join(' > ');
    var ctx = { name: t.name, path: full };
    var be = [];
    var ae = [];
    var i;
    var ok = true;
    var err = null;
    var start;
    var duration;
    var attempts = 0;
    var maxRetries = t.retries !== undefined ? t.retries : _opts.retries;
    if (res.bail) return;
    if (onlyMode && !t.only && !chainSuites.some(function (s) { return s.only; })) {
      res.skipped++;
      res.results.push({ name: full, status: 'skipped', duration: 0 });
      emit(res, 'skip', { name: full });
      return;
    }
    if (t.skip) {
      res.skipped++;
      res.results.push({ name: full, status: 'skipped', duration: 0 });
      emit(res, 'skip', { name: full });
      return;
    }
    if (!t.fn || t.fn === noop) {
      res.pending++;
      res.results.push({ name: full, status: 'pending', duration: 0 });
      emit(res, 'pending', { name: full });
      return;
    }
    if (!matchGrep(full)) {
      res.skipped++;
      res.results.push({ name: full, status: 'skipped', duration: 0 });
      return;
    }
    for (i = 0; i < chainSuites.length; i++) be = be.concat(chainSuites[i].be);
    for (i = chainSuites.length - 1; i >= 0; i--) ae = ae.concat(chainSuites[i].ae);
    while (attempts <= maxRetries) {
      ok = true;
      err = null;
      start = realDateNow();
      try {
        await runHooks(be, ctx);
        var timeoutId;
        try {
          await Promise.race([
            runBody(t, ctx),
            new Promise(function (_, rej) {
              timeoutId = realSetTimeout(function () { rej(new Error('Test timed out after ' + t.timeout + 'ms')); }, t.timeout);
            })
          ]);
        } finally {
          if (timeoutId !== undefined) realClearTimeout(timeoutId);
        }
      } catch (e) {
        ok = false;
        err = e;
      }
      try {
        await runHooks(ae, ctx);
      } catch (e2) {
        ok = false;
        err = err || e2;
      }
      duration = realDateNow() - start;
      if (ok || attempts >= maxRetries) break;
      attempts++;
    }
    var entry = { name: full, status: ok ? 'passed' : 'failed', duration: duration, attempts: attempts + 1 };
    if (duration > _opts.slow) entry.slow = true;
    if (!ok) entry.error = err;
    if (ok) {
      res.passed++;
      res.results.push(entry);
      emit(res, 'pass', entry);
    } else {
      res.failed++;
      res.results.push(entry);
      emit(res, 'fail', entry);
      if (_opts.bail) res.bail = true;
    }
  }

  function emit(res, event, data) {
    if (_opts.reporter && typeof _opts.reporter[event] === 'function') _opts.reporter[event](data);
    else if (event === 'pass' && g.console && console.log) console.log('✓ ' + data.name + (data.slow ? ' (' + data.duration + 'ms)' : ''));
    else if (event === 'fail' && g.console && console.error) console.error('✗ ' + data.name + '\n  ' + String(data.error && data.error.stack || data.error));
    else if (event === 'skip' && g.console && console.log) console.log('- ' + data.name + ' (skipped)');
    else if (event === 'pending' && g.console && console.log) console.log('○ ' + data.name + ' (pending)');
  }

  function addSkippedSuite(s, chainSuites, res) {
    var fullChain = chainSuites.concat(s);
    var prefix = fullChain.map(function (suite) { return suite.name; }).filter(Boolean);
    s.tests.forEach(function (testCase) {
      var name = prefix.concat(testCase.name).join(' > ');
      res.skipped++;
      res.results.push({ name: name, status: 'skipped', duration: 0 });
      emit(res, 'skip', { name: name });
    });
    s.suites.forEach(function (child) { addSkippedSuite(child, fullChain, res); });
  }

  async function runSuite(s, chainSuites, res, onlyMode, selectedAncestor) {
    var next = chainSuites.concat(s);
    var i;
    var selected = !!selectedAncestor || s.only;
    if (res.bail) return;
    if (s.skipped) {
      addSkippedSuite(s, chainSuites, res);
      return;
    }
    if (onlyMode && !selected && !hasSelected(s, true)) {
      addSkippedSuite(s, chainSuites, res);
      return;
    }
    try {
      await runHooks(s.ba, { suite: s.name });
    } catch (e) {
      res.failed++;
      var beforeFailure = { name: next.map(function (x) { return x.name; }).filter(Boolean).join(' > ') + ' (beforeAll)', status: 'failed', error: e };
      res.results.push(beforeFailure);
      emit(res, 'fail', beforeFailure);
    }
    for (i = 0; i < s.tests.length; i++) await runTest(next, s.tests[i], res, onlyMode && !selected);
    for (i = 0; i < s.suites.length; i++) await runSuite(s.suites[i], next, res, onlyMode, selected);
    try {
      await runHooks(s.aa, { suite: s.name });
    } catch (e2) {
      res.failed++;
      var afterFailure = { name: next.map(function (x) { return x.name; }).filter(Boolean).join(' > ') + ' (afterAll)', status: 'failed', error: e2 };
      res.results.push(afterFailure);
      emit(res, 'fail', afterFailure);
    }
  }

  function pick(map, url) {
    var keys = Object.keys(map || {});
    var i;
    for (i = 0; i < keys.length; i++) {
      if (keys[i] === '*' || url.indexOf(keys[i]) > -1) return map[keys[i]];
      try {
        if (new RegExp(keys[i]).test(url)) return map[keys[i]];
      } catch (_) {}
    }
  }

  function pack(spec, url) {
    var body;
    var status;
    var ok;
    if (spec && typeof spec === 'object' && typeof spec.json === 'function' && typeof spec.text === 'function') return spec;
    if (typeof spec === 'function') spec = spec(url);
    body = spec && typeof spec === 'object' && ('body' in spec || 'json' in spec || 'text' in spec || 'data' in spec)
      ? (spec.body !== undefined ? spec.body : spec.json !== undefined ? spec.json : spec.text !== undefined ? spec.text : spec.data)
      : spec;
    status = spec && typeof spec === 'object' && spec.status != null ? spec.status : 200;
    ok = spec && typeof spec === 'object' && spec.ok != null ? !!spec.ok : status >= 200 && status < 300;
    return {
      ok: ok,
      status: status,
      url: url || '',
      headers: spec && spec.headers || {},
      json: async function () {
        if (typeof body === 'string') {
          try {
            return JSON.parse(body);
          } catch (_) {
            return body;
          }
        }
        return body;
      },
      text: async function () {
        return typeof body === 'string' ? body : JSON.stringify(body == null ? '' : body);
      },
      clone: function () {
        return pack(spec, url);
      }
    };
  }

  /**
   * Defines a test suite.
   * @param {string} name
   * @param {Function} fn
   */
  function describe(name, fn) {
    var p = cur;
    var s = makeSuite(name, p);
    p.suites.push(s);
    cur = s;
    try {
      if (typeof fn === 'function') fn();
    } catch (e) {
      registrationErrors.push({ suite: name, error: e });
      s.tests.push({
        name: '(suite definition threw)',
        fn: function () { throw e; },
        skip: false,
        only: false,
        timeout: 5000
      });
    }
    cur = p;
  }

  describe.skip = function (name, fn) {
    var p = cur;
    var s = makeSuite(name, p);
    s.skipped = true;
    p.suites.push(s);
    cur = s;
    try { if (typeof fn === 'function') fn(); } catch (e) {
      registrationErrors.push({ suite: name, error: e });
    }
    cur = p;
  };

  describe.only = function (name, fn) {
    var p = cur;
    var s = makeSuite(name, p);
    s.only = true;
    p.suites.push(s);
    cur = s;
    try { if (typeof fn === 'function') fn(); } catch (e) {
      registrationErrors.push({ suite: name, error: e });
      s.tests.push({
        name: '(suite definition threw)',
        fn: function () { throw e; },
        skip: false,
        only: false,
        timeout: 5000
      });
    }
    cur = p;
  };

  /**
   * Defines a test case.
   * @param {string} name
   * @param {Function} fn
   */
  function it(name, fn, timeout) {
    addTest(name, fn, null, timeout);
  }

  /**
   * Defines a skipped test case.
   * @param {string} name
   * @param {Function} fn
   */
  it.skip = function (name, fn) {
    addTest(name, fn, 'skip');
  };

  /**
   * Defines an exclusive test case.
   * @param {string} name
   * @param {Function} fn
   */
  it.only = function (name, fn, timeout) {
    addTest(name, fn, 'only', timeout);
  };

  /**
   * Alias for it().
   * @param {string} name
   * @param {Function} fn
   */
  function test(name, fn, timeout) {
    it(name, fn, timeout);
  }
  test.skip = it.skip;
  test.only = it.only;
  test.each = function (rows) {
    return function (name, fn) {
      rows.forEach(function (row, index) {
        it(name + ' [' + index + ']', function () {
          return fn.apply(null, Array.isArray(row) ? row : [row]);
        });
      });
    };
  };

  /**
   * Creates an assertion chain.
   * @param {*} value
   * @returns {Object}
   */
  function expect(value) {
    return chain(value);
  }
  expect.any = function (ctor) { return { $$asymmetric: 'any', ctor: ctor }; };
  expect.objectContaining = function (obj) { return { $$asymmetric: 'objectContaining', value: obj }; };
  expect.arrayContaining = function (arr) { return { $$asymmetric: 'arrayContaining', value: arr }; };
  expect.stringContaining = function (text) { return { $$asymmetric: 'stringContaining', value: String(text) }; };
  expect.stringMatching = function (pattern) { return { $$asymmetric: 'stringMatching', value: pattern instanceof RegExp ? pattern : new RegExp(pattern) }; };
  expect.not = {
    any: function (ctor) { return { $$asymmetric: 'not', value: expect.any(ctor) }; },
    objectContaining: function (obj) { return { $$asymmetric: 'not', value: expect.objectContaining(obj) }; },
    arrayContaining: function (arr) { return { $$asymmetric: 'not', value: expect.arrayContaining(arr) }; },
    stringContaining: function (text) { return { $$asymmetric: 'not', value: expect.stringContaining(text) }; },
    stringMatching: function (pattern) { return { $$asymmetric: 'not', value: expect.stringMatching(pattern) }; }
  };

  /**
   * Registers a beforeEach hook.
   * @param {Function} fn
   */
  function beforeEach(fn) {
    push(cur.be, fn);
  }

  /**
   * Registers an afterEach hook.
   * @param {Function} fn
   */
  function afterEach(fn) {
    push(cur.ae, fn);
  }

  /**
   * Registers a beforeAll hook.
   * @param {Function} fn
   */
  function beforeAll(fn) {
    push(cur.ba, fn);
  }

  /**
   * Registers an afterAll hook.
   * @param {Function} fn
   */
  function afterAll(fn) {
    push(cur.aa, fn);
  }

  var _mocks = [];
  var mock = {
    /**
     * Creates a function spy.
     * @param {Function} [impl]
     * @returns {Function}
     */
    fn: function (impl) {
      var spy = function () {
        var args = Array.prototype.slice.call(arguments);
        var result = { type: 'incomplete', value: undefined };
        spy.mock.calls.push(args);
        spy.mock.contexts.push(this);
        if (typeof new.target !== 'undefined' && new.target) spy.mock.instances.push(this);
        spy.mock.results.push(result);
        spy.calls = spy.mock.calls;
        spy.lastCall = args;
        try {
          if (spy._once && spy._once.length) {
            spy.returnValue = spy._once.shift().apply(this, args);
            result.type = 'return';
            result.value = spy.returnValue;
            return spy.returnValue;
          }
          spy.returnValue = typeof spy.impl === 'function' ? spy.impl.apply(this, args) : undefined;
          result.type = 'return';
          result.value = spy.returnValue;
          return spy.returnValue;
        } catch (e) {
          spy.error = e;
          result.type = 'throw';
          result.value = e;
          throw e;
        }
      };
      spy.impl = impl;
      spy._once = [];
      spy.lastCall = null;
      spy.returnValue = undefined;
      spy.error = null;
      spy.mock = { calls: [], contexts: [], instances: [], results: [] };
      spy.calls = spy.mock.calls;
      spy._mockName = 'jest.fn()';
      spy.mockClear = function () {
        spy.mock.calls.length = 0;
        spy.mock.contexts.length = 0;
        spy.mock.instances.length = 0;
        spy.mock.results.length = 0;
        spy.lastCall = null;
        spy.returnValue = undefined;
        spy.error = null;
        return spy;
      };
      spy.reset = spy.mockClear;
      spy.mockReset = function () {
        spy.mockClear();
        spy._once.length = 0;
        spy.impl = undefined;
        return spy;
      };
      spy.getMockName = function () { return spy._mockName; };
      spy.mockName = function (name) { spy._mockName = String(name); return spy; };
      spy.mockImplementationOnce = function (fn) { spy._once.push(fn); return spy; };
      spy.mockReturnValue = function (val) {
        spy.impl = function () { return val; };
        return spy;
      };
      spy.mockResolvedValue = function (val) {
        spy.impl = function () { return Promise.resolve(val); };
        return spy;
      };
      spy.mockRejectedValue = function (val) {
        spy.impl = function () { return Promise.reject(val); };
        return spy;
      };
      spy.mockImplementation = function (fn) {
        spy.impl = fn;
        return spy;
      };
      spy.mockReturnValueOnce = function (val) {
        return spy.mockImplementationOnce(function () { return val; });
      };
      spy.mockResolvedValueOnce = function (val) {
        return spy.mockImplementationOnce(function () { return Promise.resolve(val); });
      };
      spy.mockRejectedValueOnce = function (val) {
        return spy.mockImplementationOnce(function () { return Promise.reject(val); });
      };
      spy.mockReturnThis = function () {
        spy.impl = function () { return this; };
        return spy;
      };
      _mocks.push(spy);
      return spy;
    },
    /**
     * Replaces global fetch with predictable responses.
     * @param {Array|Object} responses
     * @returns {Function}
     */
    fetch: function (responses) {
      var old = g.fetch;
      var had = 'fetch' in g;
      var list = Array.isArray(responses) ? responses.slice() : null;
      g.fetch = function (url, opts) {
        var u = String(url || '');
        var spec = list ? (list.length ? list.shift() : undefined) : pick(responses || {}, u);
        try { if (typeof spec === 'function') spec = spec(u, opts); }
        catch (e) { return Promise.reject(e); }
        return Promise.resolve(spec).then(function (resolved) {
          if (resolved instanceof Error) throw resolved;
          return pack(resolved, u);
        });
      };
      return function () {
        if (had) g.fetch = old;
        else delete g.fetch;
      };
    }
  };

  /**
   * Runs the queued test suites.
   * @param {Object} [opts] - {grep, bail, slow, retries, reporter}
   * @returns {Promise<{passed:number,failed:number,skipped:number,pending:number,results:Array,duration:number}>}
   */
  async function run(opts) {
    if (runPromise) return runPromise;
    runGeneration += 1;
    runPromise = runOnce(opts);
    return runPromise;
  }

  async function runOnce(opts) {
    configure(opts);
    var res = {
      passed: 0,
      failed: 0,
      skipped: 0,
      pending: 0,
      results: [],
      bail: false,
      registrationErrors: registrationErrors.slice(),
      runGeneration: runGeneration
    };
    var onlyMode = hasOnly(root);
    var start = realDateNow();
    await runSuite(root, [], res, onlyMode);
    res.duration = realDateNow() - start;
    res.total = res.passed + res.failed + res.skipped + res.pending;
    if (res.total === 0) {
      res.failed += 1;
      res.results.push({ name: '(harness)', status: 'failed', duration: 0, error: new Error('no tests registered') });
    }
    delete res.bail;
    if (g.console && console.log) console.log('\nDone: ' + res.passed + ' passed, ' + res.failed + ' failed, ' + res.skipped + ' skipped, ' + res.pending + ' pending (' + res.duration + 'ms)');
    return res;
  }

  /**
   * Formats results as TAP (Test Anything Protocol).
   * @param {Object} res - Result from run()
   * @returns {string}
   */
  function toTAP(res) {
    var lines = ['TAP version 13', '1..' + res.results.length];
    for (var i = 0; i < res.results.length; i++) {
      var r = res.results[i];
      var num = i + 1;
      if (r.status === 'passed') lines.push('ok ' + num + ' - ' + r.name);
      else if (r.status === 'failed') lines.push('not ok ' + num + ' - ' + r.name + '\n  ---\n  message: ' + String(r.error && r.error.message || r.error) + '\n  ...');
      else if (r.status === 'pending') lines.push('ok ' + num + ' - ' + r.name + ' # TODO pending');
      else lines.push('ok ' + num + ' - ' + r.name + ' # SKIP');
    }
    lines.push('# passed: ' + res.passed, '# failed: ' + res.failed, '# skipped: ' + res.skipped, '# pending: ' + res.pending, '# duration: ' + res.duration + 'ms');
    return lines.join('\n');
  }

  /**
   * Formats results as Markdown report.
   * @param {Object} res - Result from run()
   * @param {Object} [opts] - {title, timestamp}
   * @returns {string}
   */
  function toMarkdown(res, opts) {
    opts = opts || {};
    var title = opts.title || 'Test Results';
    var ts = opts.timestamp !== false ? new Date().toISOString() : '';
    var lines = [];
    var failures = [];
    var slow = [];
    var suites = {};
    lines.push('# ' + title);
    lines.push('');
    if (ts) lines.push('> Generated: ' + ts);
    lines.push('');
    lines.push('## Summary');
    lines.push('');
    lines.push('| Metric | Count |');
    lines.push('|--------|-------|');
    lines.push('| ✅ Passed | ' + res.passed + ' |');
    lines.push('| ❌ Failed | ' + res.failed + ' |');
    lines.push('| ⏭️ Skipped | ' + res.skipped + ' |');
    lines.push('| ○ Pending | ' + res.pending + ' |');
    lines.push('| **Total** | **' + res.results.length + '** |');
    lines.push('| ⏱️ Duration | ' + res.duration + 'ms |');
    lines.push('');
    if (res.failed === 0) lines.push('🎉 **All tests passed!**');
    else lines.push('⚠️ **' + res.failed + ' test(s) failed.**');
    lines.push('');
    // Group by suite
    for (var i = 0; i < res.results.length; i++) {
      var r = res.results[i];
      var parts = r.name.split(' > ');
      var suite = parts.length > 1 ? parts.slice(0, -1).join(' > ') : '(root)';
      var testName = parts[parts.length - 1];
      if (!suites[suite]) suites[suite] = [];
      suites[suite].push({ name: testName, status: r.status, duration: r.duration, error: r.error, slow: r.slow, attempts: r.attempts });
      if (r.status === 'failed') failures.push(r);
      if (r.slow) slow.push(r);
    }
    lines.push('## Results');
    lines.push('');
    var suiteNames = Object.keys(suites);
    for (var s = 0; s < suiteNames.length; s++) {
      lines.push('### ' + suiteNames[s]);
      lines.push('');
      lines.push('| Status | Test | Duration |');
      lines.push('|--------|------|----------|');
      var tests = suites[suiteNames[s]];
      for (var t = 0; t < tests.length; t++) {
        var icon = tests[t].status === 'passed' ? '✅' : tests[t].status === 'failed' ? '❌' : tests[t].status === 'pending' ? '○' : '⏭️';
        var dur = tests[t].duration !== undefined ? tests[t].duration + 'ms' : '-';
        if (tests[t].slow) dur = '⚠️ ' + dur;
        var retry = tests[t].attempts > 1 ? ' (retry ×' + (tests[t].attempts - 1) + ')' : '';
        lines.push('| ' + icon + ' | ' + tests[t].name + retry + ' | ' + dur + ' |');
      }
      lines.push('');
    }
    if (failures.length) {
      lines.push('## Failures');
      lines.push('');
      for (var f = 0; f < failures.length; f++) {
        lines.push('### ❌ ' + failures[f].name);
        lines.push('');
        lines.push('```');
        lines.push(String(failures[f].error && failures[f].error.stack || failures[f].error));
        lines.push('```');
        lines.push('');
      }
    }
    if (slow.length) {
      lines.push('## Slow Tests (>' + _opts.slow + 'ms)');
      lines.push('');
      lines.push('| Test | Duration |');
      lines.push('|------|----------|');
      for (var sl = 0; sl < slow.length; sl++) {
        lines.push('| ' + slow[sl].name + ' | ' + slow[sl].duration + 'ms |');
      }
      lines.push('');
    }
    return lines.join('\n');
  }

  /**
   * Installs the public API onto globalThis.
   * @returns {Function}
   */
  function installGlobals() {
    var names = ['describe', 'it', 'test', 'expect', 'beforeEach', 'afterEach', 'beforeAll', 'afterAll', 'mock', 'run'];
    var prev = {};
    var i;
    for (i = 0; i < names.length; i++) {
      prev[names[i]] = g[names[i]];
      g[names[i]] = api[names[i]];
    }
    return function () {
      for (i = 0; i < names.length; i++) {
        if (prev[names[i]] === undefined) delete g[names[i]];
        else g[names[i]] = prev[names[i]];
      }
    };
  }

  var _restores = [];
  mock.spyOn = function (obj, method) {
    var ownDescriptor = Object.getOwnPropertyDescriptor(obj, method);
    var original = obj[method];
    if (typeof original !== 'function') throw new TypeError('mock.spyOn target must be a function');
    if (ownDescriptor && !ownDescriptor.configurable && !ownDescriptor.writable) {
      throw new TypeError('mock.spyOn target is not configurable');
    }
    var spy = mock.fn(function () { return original.apply(this, arguments); });
    if (ownDescriptor && !Object.prototype.hasOwnProperty.call(ownDescriptor, 'value')) {
      throw new TypeError('mock.spyOn supports methods, not accessors');
    }
    Object.defineProperty(obj, method, {
      configurable: ownDescriptor ? ownDescriptor.configurable : true,
      enumerable: ownDescriptor ? ownDescriptor.enumerable : true,
      writable: ownDescriptor ? ownDescriptor.writable : true,
      value: spy
    });
    spy.mockRestore = function () {
      if (ownDescriptor) Object.defineProperty(obj, method, ownDescriptor);
      else delete obj[method];
      return obj;
    };
    _restores.push(spy.mockRestore);
    return spy;
  };
  mock.clearAllMocks = function () {
    _mocks.forEach(function (spy) { spy.mockClear(); });
  };
  mock.resetAllMocks = function () {
    _mocks.forEach(function (spy) { spy.mockReset(); });
  };
  mock.restoreAllMocks = function () {
    while (_restores.length) _restores.pop()();
  };

  var fakeClock = null;
  mock.useFakeTimers = function (now) {
    if (fakeClock) return mock;
    var nativeDate = g.Date;
    var currentTime = now instanceof Date ? now.getTime() : (typeof now === 'number' ? now : realDateNow());
    var nextId = 1;
    var timers = [];
    var original = {
      setTimeout: g.setTimeout,
      clearTimeout: g.clearTimeout,
      setInterval: g.setInterval,
      clearInterval: g.clearInterval,
      requestAnimationFrame: g.requestAnimationFrame,
      cancelAnimationFrame: g.cancelAnimationFrame,
      Date: nativeDate
    };
    function schedule(callback, delay, interval, args) {
      if (typeof callback !== 'function') throw new TypeError('Timer callback must be a function');
      var id = nextId++;
      timers.push({ id: id, due: currentTime + Math.max(0, Number(delay) || 0), interval: interval, callback: callback, args: args });
      return id;
    }
    function removeTimer(id) {
      timers = timers.filter(function (timer) { return timer.id !== id; });
    }
    function nextTimer(deadline, ids) {
      var selected = null;
      timers.forEach(function (timer) {
        if (timer.due > deadline || (ids && ids.indexOf(timer.id) < 0)) return;
        if (!selected || timer.due < selected.due || (timer.due === selected.due && timer.id < selected.id)) selected = timer;
      });
      return selected;
    }
    function runUntil(deadline, ids, limit) {
      var count = 0;
      var timer;
      while ((timer = nextTimer(deadline, ids))) {
        if (++count > limit) throw new Error('Fake timer limit exceeded');
        currentTime = timer.due;
        if (timer.interval) timer.due += timer.interval;
        else removeTimer(timer.id);
        timer.callback.apply(g, timer.args);
      }
      currentTime = deadline;
    }
    function FakeDate() {
      var args = Array.prototype.slice.call(arguments);
      if (!(this instanceof FakeDate)) return new nativeDate(currentTime).toString();
      if (args.length === 0) return new nativeDate(currentTime);
      return new (Function.prototype.bind.apply(nativeDate, [null].concat(args)))();
    }
    FakeDate.prototype = nativeDate.prototype;
    FakeDate.now = function () { return currentTime; };
    FakeDate.parse = nativeDate.parse;
    FakeDate.UTC = nativeDate.UTC;
    g.setTimeout = function (callback, delay) {
      return schedule(callback, delay, 0, Array.prototype.slice.call(arguments, 2));
    };
    g.clearTimeout = removeTimer;
    g.setInterval = function (callback, delay) {
      var interval = Math.max(1, Number(delay) || 0);
      return schedule(callback, interval, interval, Array.prototype.slice.call(arguments, 2));
    };
    g.clearInterval = removeTimer;
    if (typeof original.requestAnimationFrame === 'function') {
      g.requestAnimationFrame = function (callback) {
        return schedule(function () { callback(currentTime); }, 16, 0, []);
      };
      g.cancelAnimationFrame = removeTimer;
    }
    g.Date = FakeDate;
    fakeClock = {
      now: function () { return currentTime; },
      advance: function (ms) {
        if (ms < 0) throw new RangeError('Cannot move fake time backwards');
        runUntil(currentTime + ms, null, 100000);
      },
      runPending: function () {
        var pending = timers.slice().sort(function (a, b) { return a.due - b.due || a.id - b.id; });
        var deadline = currentTime;
        pending.forEach(function (scheduled) {
          var timer = null;
          for (var i = 0; i < timers.length; i++) {
            if (timers[i].id === scheduled.id) { timer = timers[i]; break; }
          }
          if (!timer) return;
          currentTime = Math.max(currentTime, timer.due);
          deadline = Math.max(deadline, currentTime);
          if (timer.interval) timer.due += timer.interval;
          else removeTimer(timer.id);
          timer.callback.apply(g, timer.args);
        });
        currentTime = deadline;
      },
      runAll: function () {
        var count = 0;
        while (timers.length) {
          if (++count > 1000) throw new Error('Fake timer limit exceeded; recurring timers may be pending');
          runUntil(nextTimer(Infinity).due, null, 100000);
        }
      },
      clear: function () { timers.length = 0; },
      count: function () { return timers.length; },
      setNow: function (value) {
        var timestamp = value instanceof Date ? value.getTime() : Number(value);
        if (!Number.isFinite(timestamp)) throw new TypeError('Fake system time must be a valid date or timestamp');
        currentTime = timestamp;
      },
      restore: function () {
        g.setTimeout = original.setTimeout;
        g.clearTimeout = original.clearTimeout;
        g.setInterval = original.setInterval;
        g.clearInterval = original.clearInterval;
        if (original.requestAnimationFrame !== undefined) g.requestAnimationFrame = original.requestAnimationFrame;
        if (original.cancelAnimationFrame !== undefined) g.cancelAnimationFrame = original.cancelAnimationFrame;
        g.Date = original.Date;
        fakeClock = null;
      }
    };
    return mock;
  };
  mock.useRealTimers = function () {
    if (fakeClock) fakeClock.restore();
    return mock;
  };
  mock.advanceTimersByTime = function (ms) {
    if (!fakeClock) throw new Error('Fake timers are not enabled');
    fakeClock.advance(ms);
  };
  mock.advanceTimersByTimeAsync = async function (ms) {
    mock.advanceTimersByTime(ms);
    await Promise.resolve();
  };
  mock.runOnlyPendingTimers = function () {
    if (!fakeClock) throw new Error('Fake timers are not enabled');
    fakeClock.runPending();
  };
  mock.runAllTimers = function () {
    if (!fakeClock) throw new Error('Fake timers are not enabled');
    fakeClock.runAll();
  };
  mock.runAllTimersAsync = async function () {
    mock.runAllTimers();
    await Promise.resolve();
  };
  mock.clearAllTimers = function () {
    if (!fakeClock) throw new Error('Fake timers are not enabled');
    fakeClock.clear();
  };
  mock.getTimerCount = function () {
    if (!fakeClock) throw new Error('Fake timers are not enabled');
    return fakeClock.count();
  };
  mock.setSystemTime = function (time) {
    if (!fakeClock) throw new Error('Fake timers are not enabled');
    fakeClock.setNow(time);
  };
  mock.now = function () {
    return fakeClock ? fakeClock.now() : realDateNow();
  };

  var api = {
    describe: describe,
    it: it,
    test: test,
    expect: expect,
    beforeEach: beforeEach,
    afterEach: afterEach,
    beforeAll: beforeAll,
    afterAll: afterAll,
    mock: mock,
    run: run,
    configure: configure,
    toTAP: toTAP,
    toMarkdown: toMarkdown,
    installGlobals: installGlobals
  };

  return api;
})();
