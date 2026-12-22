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
  const snapshot = 'd5bbea53c31dea2aef0f385397a06dbb64c2a13c';
  const version = '76564c682cf639f0cb923f4c2307bb7805a5a60b81fc39af44ad592ea1135edb';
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

  async function load(signal) {
    const config = await fetch('web/manifest.json', { cache: 'no-cache', signal });
    if (!config.ok) throw Error('manifest ' + config.status);
    const plan = await config.json();
    const files = new Map();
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
      tell('载入三园　' + (read / 1e6).toFixed(1) + ' / ' + Math.ceil(total / 1e6) + ' MB');
    }
    async function read(path, attempt = 0) {
      const local = path + '?v=' + plan.sha256.slice(0, 12);
      // A stalled Pages fallback needn't discard the other completed files.
      // Try the pinned copy once more. Forks only retry their own files.
      const urls = base ? [base + path, local, base + path] : [local, local];
      const url = urls[attempt];
      const retry = attempt > 0;
      const current = new AbortController();
      const abort = () => current.abort();
      signal.addEventListener('abort', abort, { once: true });
      let timer;
      function watch() {
        clearTimeout(timer);
        timer = setTimeout(abort, retry ? 45000 : 20000);
      }
      try {
        watch();
        const r = await fetch(url, { cache: retry ? 'reload' : 'default', signal: current.signal });
        if (!r.ok) throw Error(path + ' ' + r.status);
        const data = new Uint8Array(plan.sizes[path]);
        const reader = r.body.getReader();
        let size = 0;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          watch();
          data.set(value, size);
          size += value.byteLength;
          progress(path, size);
        }
        if (size !== data.length) throw Error(path + ' length mismatch');
        const text = path === plan.template || path.endsWith('.js');
        files.set(path, text ? new TextDecoder().decode(data) : await encode(data.buffer));
        return;
      } catch (e) {
        if (attempt + 1 === urls.length || signal.aborted) throw e;
        progress(path, 0);
      } finally {
        clearTimeout(timer);
        signal.removeEventListener('abort', abort);
      }
      return read(path, attempt + 1);
    }
    async function worker() {
      while (queue.length && !signal.aborted) await read(queue.shift());
    }
    await Promise.all(Array.from({ length: 6 }, worker));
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
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(html));
    const hash = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
    if (hash !== plan.sha256) throw Error('Game checksum mismatch');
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
    const offline = el('fallback');
    offline.href = el('get').href;
    const slow = host ? setTimeout(() => { offline.hidden = false; }, 9000) : null;
    let html;
    try {
      html = await load(controller.signal);
    } catch (err) {
      controller.abort();
      if (host) offline.hidden = false;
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
