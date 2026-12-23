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
  const snapshot = '780084705af348d51cdd90451e4761ec5dcfaffe';
  const version = 'b71d1341e6260623a2e7940460f58de62649c218552f13eef65d7d02f141b760';
  const published = host?.[1] === 'mygudou' && name === 'yuanmingyuan';
  const mirror = 'https://raw.githubusercontent.com/mygudou/yuanmingyuan/' + snapshot + '/';
  if (host && /^[\w.-]+$/.test(name)) {
    const repo = 'https://github.com/' + host[1] + '/' + name;
    el('repo').href = repo;
    el('get').href = repo + '/releases/latest/download/Yuanmingyuan-1860.zip';
    el('get').textContent = '下载离线版';
  }

  function encode(buffer) {
    const bytes = new Uint8Array(buffer);
    if (bytes.toBase64) return bytes.toBase64();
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
  async function attempt(action) {
    let timer;
    try {
      const limit = new Promise(resolve => { timer = setTimeout(resolve, 1800); });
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
    const cache = await attempt(() => caches.open('three-gardens-v1:' + directory.pathname));
    if (!cache) return null;
    const keys = new Map();
    for (const [path, id] of Object.entries(plan.digests)) {
      if (/^[0-9a-f]{64}$/.test(id)) keys.set(path, new URL('.garden/' + id, directory).href);
    }
    let writable = true;
    return {
      async get(path) {
        const key = keys.get(path);
        if (!key) return null;
        const data = await attempt(async () => {
          const response = await cache.match(key);
          return response && new Uint8Array(await response.arrayBuffer());
        });
        if (!data) return null;
        if (data.byteLength === plan.sizes[path] && await digest(data) === plan.digests[path]) return data;
        await attempt(() => cache.delete(key));
        return null;
      },
      async put(path, bytes) {
        if (!writable || !keys.has(path)) return;
        const saved = await attempt(async () => {
          await cache.put(keys.get(path), new Response(bytes));
          return true;
        });
        if (!saved) writable = false;
      },
      async prune() {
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
    const queue = Object.keys(plan.sizes).sort((a, b) => plan.sizes[b] - plan.sizes[a]);
    const total = Object.values(plan.sizes).reduce((x, y) => x + y, 0);
    const base = published && plan.sha256 === version ? mirror : '';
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
    async function keep(path, data) {
      const text = path === plan.template || path.endsWith('.js');
      files.set(path, text ? new TextDecoder().decode(data) : await encode(data.buffer));
    }
    async function read(path, attempt = 0) {
      if (!attempt && disk) {
        const data = await disk.get(path);
        if (data) {
          reused += data.byteLength;
          progress(path, data.byteLength);
          return keep(path, data);
        }
      }
      if (signal.aborted) throw signal.reason;
      const local = path + '?v=' + plan.sha256.slice(0, 12);
      // A stalled Pages fallback needn't discard the other completed files.
      // Try the pinned copy once more. Forks only retry their own files.
      const urls = base ? [base + path, local, base + path] : [local, local];
      const url = urls[attempt];
      const retry = attempt > 0;
      const current = new AbortController();
      const abort = () => current.abort();
      signal.addEventListener('abort', abort, { once: true });
      // On a cold connection several of the large models can wait for
      // a cache fill at once. Allow time for the first byte in proportion
      // to file size. After that, watch only for a gap in the stream.
      const bytes = plan.sizes[path];
      const idle = retry ? 45000 : 20000;
      const startup = bytes > 160000 ? Math.min(45000, Math.ceil(bytes / 1e6) * 10000) : 0;
      let timer;
      function watch(delay) {
        clearTimeout(timer);
        timer = setTimeout(abort, delay);
      }
      try {
        watch(idle + startup);
        const r = await fetch(url, { cache: retry ? 'reload' : 'default', signal: current.signal });
        if (!r.ok) throw Error(path + ' ' + r.status);
        const data = new Uint8Array(plan.sizes[path]);
        const reader = r.body.getReader();
        let size = 0;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          watch(idle + Math.min(startup, 12000));
          data.set(value, size);
          size += value.byteLength;
          progress(path, size);
        }
        clearTimeout(timer);
        if (size !== data.length) throw Error(path + ' length mismatch');
        if (plan.digests && await digest(data) !== plan.digests[path]) throw Error(path + ' checksum mismatch');
        await Promise.all([keep(path, data), disk?.put(path, data)]);
        return;
      } catch (e) {
        limit = Math.min(limit, 6);
        if (attempt + 1 === urls.length || signal.aborted) throw e;
        progress(path, 0);
      } finally {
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
        while (queue.length && active < laneCount(plan.sizes[queue[0]])) {
          active++;
          read(queue.shift()).then(() => { active--; refill(); }, fail);
        }
        if (active === 0) resolve();
      }
      refill();
    });
    meter.value = 100;
    tell('展开舆图，正在核对游戏文件…');
    const expand = str => str.replace(/@@FILE:([\w./-]+)@@/g, (_, path) => files.get(path));
    const script = plan.sources.map(path => files.get(path)).join('\n');
    const episode = expand(plan.episode).replace('@@SOURCES@@', () => script);
    const html = files.get(plan.template)
      .replace('</head>', () => expand(plan.head))
      .replace(/@@ASSET:([\w.-]+)@@/g, (_, asset) => files.get('garden/assets/' + asset))
      .replace('@@CAMPAIGN@@', () => episode);
    files.clear();
    if (await digest(new TextEncoder().encode(html)) !== plan.sha256) throw Error('Game checksum mismatch');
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
