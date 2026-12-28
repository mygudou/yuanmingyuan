// GitHub Pages serves the same sources as the Python build. Only download
// the full game when requested. No visitor account or API token is needed.
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const meter = document.querySelector('progress');
  const tell = msg => { el('message').textContent = msg; };
  const host = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
  const name = location.pathname.split('/')[1];
  // Use the immutable release snapshot only for this exact game. A fork or
  // a new build loads its own tree. Never accept a mismatched assembled game.
  const snapshot = '979c807f0b10c5f642db4a00ec0d4bb1fc48f41d';
  const version = 'dfd3eb2aba9f0d0c2e4d0fb05b3812783a640bb5de0b5e3dac467e895a33aba1';
  const published = host?.[1] === 'mygudou' && name === 'yuanmingyuan';
  const mirror = 'https://raw.githubusercontent.com/mygudou/yuanmingyuan/' + snapshot + '/';
  if (host && /^[\w.-]+$/.test(name)) {
    const repo = 'https://github.com/' + host[1] + '/' + name;
    el('repo').href = repo;
    el('get').href = repo + '/releases/latest/download/Yuanmingyuan-1860.zip';
    el('get').textContent = '下载离线版';
  }

  function encode(buffer, restore = false) {
    const bytes = new Uint8Array(buffer);
    if (!restore && bytes.toBase64) return bytes.toBase64();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(new Blob([bytes]));
    });
  }

  async function digest(bytes) {
    const sum = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(sum), n => n.toString(16).padStart(2, '0')).join('');
  }

  // Only the game's public static files live here. No service worker or
  // browser-wide cleanup. A denied or slow disk must not prevent play.
  async function attempt(action, ms = 1800) {
    let timer;
    try {
      const limit = new Promise(resolve => { timer = setTimeout(resolve, ms); });
      return await Promise.race([action(), limit]);
    } catch {
      return undefined;
    } finally {
      clearTimeout(timer);
    }
  }

  async function openFiles(plan) {
    if (!plan.digests) return null;
    const directory = new URL('./', location.href);
    // Missing the first deadline must not discard a working store for
    // this entire visit. Network transfers can start while it wakes up.
    let cache, grace;
    const opening = (async () => {
      try {
        cache = await caches.open('three-gardens-v1:' + directory.pathname);
        return cache;
      } catch {
        return null;
      }
    })();
    if (await attempt(() => opening) === null) return null;
    const keys = new Map();
    for (const [path, id] of Object.entries(plan.digests)) {
      if (/^[0-9a-f]{64}$/.test(id)) keys.set(path, new URL('.garden/' + id, directory).href);
    }
    // CacheStorage opens before its index is necessarily in memory.
    // A slow first read used to fetch whole archives even on a full disk.
    // Bound the cost of a stalled backend across the whole visit.
    let writable = true, present, stalled = 0;
    const late = new Set();
    const readTime = path => Math.min(7200, 3400 + Math.ceil(plan.sizes[path] / 2000));
    return {
      async list() {
        if (!cache) return;
        const index = (async () => {
          const urls = new Set((await cache.keys()).map(entry => entry.url));
          return new Set([...keys].filter(([, url]) => urls.has(url)).map(([path]) => path));
        })().catch(() => null);
        present = await attempt(() => index, 5400);
        if (present === undefined) present = await attempt(() => index, 2300);
        return present;
      },
      async get(path) {
        const key = keys.get(path);
        if (!cache || !key || stalled >= 3 || (present && !present.has(path))) return null;
        const reading = (async () => {
          const response = await cache.match(key);
          return response ? new Uint8Array(await response.arrayBuffer()) : null;
        })().catch(() => null);
        let data = await attempt(() => reading, readTime(path));
        // Give a confirmed file one more slice of time, without issuing
        // a second match or penalising misses on an empty disk.
        if (data === undefined && present?.has(path)) data = await attempt(() => reading, 2300);
        if (data === undefined) stalled++;
        if (!data) return null;
        if (data.byteLength === plan.sizes[path] && await digest(data) === plan.digests[path]) return data;
        await attempt(() => cache.delete(key));
        return null;
      },
      async put(path, bytes) {
        if (!writable || late.size >= 12 || !keys.has(path)) return;
        if (!cache) await (grace ??= attempt(() => opening, 1250));
        if (!cache) return;
        // A timeout cannot cancel Cache.put. Count only writes that are
        // still outstanding. One busy batch (six writes) leaves room for
        // the next, but a stuck disk never accumulates the whole game.
        const writing = (async () => {
          try {
            await cache.put(keys.get(path), new Response(bytes));
            return true;
          } catch {
            writable = false;
            return false;
          }
        })();
        if (await attempt(() => writing, late.size ? 1800 : readTime(path)) === undefined) {
          late.add(writing);
          writing.then(() => late.delete(writing));
        }
      },
      async prune() {
        if (!cache) return;
        // Keep a partial download until a complete new game is verified.
        const live = new Set(keys.values());
        await attempt(async () => {
          const prefix = new URL('.garden/', directory).href;
          const old = (await cache.keys()).filter(request => request.url.startsWith(prefix) && !live.has(request.url));
          await Promise.all(old.map(request => cache.delete(request.url)));
        });
      }
    };
  }

  // Optional bundles save a long tail of small requests on the first
  // ride. The cache still stores each member separately. After an update,
  // prefer the individual files when most of a bundle is unchanged.
  async function downloads(plan, disk) {
    const single = new Set(Object.keys(plan.sizes));
    const groups = new Map();
    if (plan.digests && Array.isArray(plan.bundles) && plan.bundles.length) {
      const present = await disk?.list();
      for (const item of plan.bundles) {
        if (!item || !/^web\/[a-z]+\.bin$/.test(item.path) || groups.has(item.path) || single.has(item.path) ||
            !Number.isSafeInteger(item.size) || item.size <= 0 || !/^[a-f0-9]{64}$/.test(item.sha256) ||
            !(item.encoding === 'identity' || (item.encoding === 'gzip' && typeof DecompressionStream === 'function')) ||
            !Array.isArray(item.members) || item.members.length < 2 ||
            new Set(item.members).size !== item.members.length || !item.members.every(path => single.has(path))) continue;
        let raw = 0, saved = 0;
        for (const path of item.members) {
          raw += plan.sizes[path];
          if (present?.has(path)) saved += plan.sizes[path];
        }
        // A single cached texture can be almost a megabyte. After a
        // partial first visit resume those groups from the loose files.
        if (!raw || saved > raw / 3 || (saved && item.path.startsWith('web/garden'))) continue;
        groups.set(item.path, { ...item, raw });
        item.members.forEach(path => single.delete(path));
      }
    }
    const length = path => groups.get(path)?.size ?? plan.sizes[path];
    const queue = [...single, ...groups.keys()].sort((a, b) => length(b) - length(a));
    return { groups, length, queue };
  }

  async function unpack(group, bytes, plan, accept) {
    if (group.encoding === 'gzip') {
      const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
      bytes = new Uint8Array(group.raw);
      let n = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (n + value.byteLength > bytes.length) {
          await reader.cancel();
          throw Error('Oversized game bundle');
        }
        bytes.set(value, n);
        n += value.byteLength;
      }
      if (n !== bytes.length) throw Error('Incomplete game bundle');
    }
    if (bytes.byteLength !== group.raw) throw Error('Wrong bundle size');
    // slice, not subarray. Binary assets must never encode the adjoining
    // file, and cache entries must not retain the entire decompressed buffer.
    let from = 0;
    const parts = group.members.map(path => {
      const end = from + plan.sizes[path];
      const data = bytes.slice(from, end);
      from = end;
      return { path, data };
    });
    await Promise.all(parts.map(async ({ path, data }) => {
      if (await digest(data) !== plan.digests[path]) throw Error(path + ' bundle checksum mismatch');
    }));
    // Bound cache writes even on a completely empty disk.
    for (let i = 0; i < parts.length; i += 6) {
      await Promise.all(parts.slice(i, i + 6).map(({ path, data }) => accept(path, data)));
    }
  }

  async function load(signal) {
    const config = await fetch('web/manifest.json', { cache: 'no-cache', signal });
    if (!config.ok) throw Error('manifest ' + config.status);
    const plan = await config.json();
    const files = new Map();
    const disk = await openFiles(plan);
    let reused = 0;
    // Keep the large model and textures bounded. Once the queue is down
    // to short scripts, fill the round trips with more independent files.
    // Back off on slow connections and after any failed request.
    const connection = globalThis.navigator?.connection;
    const slow = connection?.saveData || /^(slow-2g|2g)$/.test(connection?.effectiveType);
    let limit = slow ? 4 : connection?.effectiveType === '3g' ? 6 : 16;
    const laneCount = bytes => Math.min(limit, bytes > 1_000_000 ? 6 : bytes > 160_000 ? 10 : 16);
    const { groups, length, queue } = await downloads(plan, disk);
    const total = Object.values(plan.sizes).reduce((x, y) => x + y, 0);
    const base = published && plan.sha256 === version ? mirror : '';
    // Large models share a connection. If it is making slow progress,
    // send at most two of the remaining requests to the same immutable
    // snapshot we use for recovery. No racing copies or extra lanes.
    let firstWire, transferred = 0, helpers = 0, backupFailed = false;
    function share(bytes) {
      if (!base || slow || backupFailed || bytes < 900000 || helpers >= 2) return false;
      const elapsed = performance.now() - firstWire;
      return elapsed >= 5500 && transferred < 3500 * elapsed;
    }
    const counts = new Map();
    let lastPaint = 0;
    function progress(path, size) {
      counts.set(path, size);
      if (performance.now() - lastPaint < 100) return;
      lastPaint = performance.now();
      const read = [...counts.values()].reduce((a, b) => a + b, 0);
      meter.value = Math.min(100, read / total * 100);
      const cached = reused > 1000000 ? '　·　已复用 ' + Math.floor(reused / 1e6) + ' MB' : '';
      tell('载入三园　' + (read / 1e6).toFixed(1) + ' / ' + Math.ceil(total / 1e6) + ' MB' + cached);
    }
    async function keep(path, data, restore = false) {
      const text = path === plan.template || path.endsWith('.js');
      files.set(path, text ? new TextDecoder().decode(data) : await encode(data.buffer, restore));
    }
    async function accept(path, data) {
      if (signal.aborted) throw signal.reason;
      await Promise.all([keep(path, data), disk?.put(path, data)]);
    }
    async function read(path, attempt = 0) {
      const group = groups.get(path);
      if (!group && !attempt && disk) {
        const data = await disk.get(path);
        if (data) {
          reused += data.byteLength;
          progress(path, data.byteLength);
          return keep(path, data);
        }
      }
      if (signal.aborted) throw signal.reason;
      // Reuse the connection that served this page. Unchanged models and
      // textures keep their URLs across releases, even without Cache Storage.
      const expected = group?.sha256 ?? plan.digests?.[path];
      const local = path + '?v=' + (expected ?? plan.sha256).slice(0, 12);
      // Retry a missing or stale file via this build's immutable snapshot.
      // Forks and unpublished builds only retry their own files.
      const urls = base ? [local, base + path, local] : [local, local];
      firstWire ??= performance.now();
      const helper = !attempt && expected && share(length(path));
      const url = helper ? base + path : urls[attempt];
      if (helper) helpers++;
      const retry = attempt > 0;
      const current = new AbortController();
      const abort = () => current.abort();
      signal.addEventListener('abort', abort, { once: true });
      // On a cold connection several of the large models can wait for
      // a cache fill at once. Allow time for the first byte in proportion
      // to file size. After that, watch only for a gap in the stream.
      const bytes = length(path);
      const idle = retry ? 45000 : 20000;
      const startup = bytes > 160000 ? Math.min(45000, Math.ceil(bytes / 1e6) * 10000) : 0;
      let timer;
      function watch(delay) {
        clearTimeout(timer);
        timer = setTimeout(abort, delay);
      }
      try {
        // A network may serve Pages but block the second host. Let
        // an unopened helper fall back to Pages without using its full
        // cold-start allowance. A normal retry still gets that time.
        watch(helper ? 14000 : idle + startup);
        const r = await fetch(url, { cache: retry ? 'reload' : 'default', signal: current.signal });
        if (!r.ok) throw Error(path + ' ' + r.status);
        const data = new Uint8Array(bytes);
        const reader = r.body.getReader();
        let size = 0;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          transferred += value.byteLength;
          watch(idle + Math.min(startup, !retry && !helper && helpers ? 31000 : 12000));
          data.set(value, size);
          size += value.byteLength;
          progress(path, group ? Math.floor(size / bytes * group.raw) : size);
        }
        clearTimeout(timer);
        if (size !== data.length) throw Error(path + ' length mismatch');
        if (plan.digests && await digest(data) !== expected) throw Error(path + ' checksum mismatch');
        if (group) await unpack(group, data, plan, accept);
        else await accept(path, data);
        return;
      } catch (e) {
        if (signal.aborted) throw e;
        if (base && url === base + path) backupFailed = true;
        if (helper) {
          // The snapshot was tried first. A partial or corrupt result
          // never reaches the game. Try this file once from Pages.
          progress(path, 0);
          return read(path, 2);
        }
        if (group) {
          // A stale CDN, bad bundle or missing decoder only costs this
          // request. Its original files retain their ordinary retry paths.
          progress(path, 0);
          queue.push(...group.members);
          return;
        }
        limit = Math.min(limit, 6);
        if (attempt + 1 === urls.length) throw e;
        progress(path, 0);
      } finally {
        if (helper) helpers--;
        clearTimeout(timer);
        signal.removeEventListener('abort', abort);
      }
      return read(path, attempt + 1);
    }
    await new Promise((resolve, reject) => {
      let active = 0, failed = false;
      function fail(error) {
        failed = true;
        reject(error);
      }
      function refill() {
        if (failed) return;
        if (signal.aborted) return fail(signal.reason);
        while (queue.length && active < laneCount(length(queue[0]))) {
          active++;
          read(queue.shift()).then(() => { active--; refill(); }, fail);
        }
        if (active === 0) resolve();
      }
      refill();
    });
    meter.value = 100;
    tell('展开舆图，正在核对游戏文件…');
    async function assemble() {
      if (files.size !== Object.keys(plan.sizes).length) return null;
      const expand = str => str.replace(/@@FILE:([\w./-]+)@@/g, (_, path) => files.get(path));
      const script = plan.sources.map(path => files.get(path)).join('\n');
      const episode = expand(plan.episode).replace('@@SOURCES@@', () => script);
      const html = files.get(plan.template)
        .replace('</head>', () => expand(plan.head))
        .replace(/@@ASSET:([\w.-]+)@@/g, (_, asset) => files.get('garden/assets/' + asset))
        .replace('@@CAMPAIGN@@', () => episode);
      files.clear();
      return await digest(new TextEncoder().encode(html)) === plan.sha256 ? html : null;
    }
    let html = await assemble();
    if (!html && disk) {
      // All downloads passed their own checks. Try one fresh conversion
      // from the verified raw bytes before asking the rider to reload.
      // A bad manifest, lost file or second mismatch must still stop here.
      files.clear();
      const present = await disk.list();
      const paths = Object.keys(plan.sizes);
      if (paths.every(path => present?.has(path))) {
        tell('正在用本机文件重新展开舆图…');
        for (let i = 0; i < paths.length; i += 4) {
          const batch = paths.slice(i, i + 4);
          const parts = await Promise.all(batch.map(path => disk.get(path)));
          if (!parts.every(Boolean) || signal.aborted) break;
          await Promise.all(parts.map((data, j) => keep(batch[j], data, true)));
        }
        html = await assemble();
      }
    }
    if (!html) throw Error('Game checksum mismatch');
    await disk?.prune();
    return html;
  }

  el('start').onclick = async () => {
    if (location.protocol === 'file:') {
      tell('从源码运行请先执行 python3 campaign/rebuild.py，再打开 public/game.html。');
      return;
    }
    const controller = new AbortController();
    el('start').hidden = true;
    el('meter').hidden = false;
    meter.value = 0;
    tell('正在载入三园…');
    globalThis.RiderParcel?.show(document.querySelector('main'), 'site');
    const offline = el('fallback');
    offline.href = el('get').href;
    const slow = host ? setTimeout(() => { offline.hidden = false; }, 9000) : null;
    let html;
    try {
      html = await load(controller.signal);
    } catch (err) {
      controller.abort();
      if (host) offline.hidden = false;
      globalThis.RiderParcel?.hide(document.querySelector('main'));
      console.error(err);
      el('start').textContent = '重新载入';
      el('start').hidden = false;
      el('meter').hidden = true;
      tell('载入中断，请重试。也可以下载离线版，解压后打开 game.html。');
      return;
    } finally {
      clearTimeout(slow);
    }
    document.open();
    document.write(html);
    document.close();
  };
})();
