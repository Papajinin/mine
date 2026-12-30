// ==========================================================
// store.js : 이 기기에 저장 (IndexedDB). 바뀐 구역만 저장한다
// ==========================================================
function openStore() {
  const NAME = 'zero-game';
  const wait = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  return new Promise((ok, no) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('sectors'); r.result.createObjectStore('meta'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  }).then(db => ({
    async load() {
      const t = db.transaction(['sectors', 'meta']);
      const [meta, keys, vals] = await Promise.all([wait(t.objectStore('meta').get('game')), wait(t.objectStore('sectors').getAllKeys()), wait(t.objectStore('sectors').getAll())]);
      return { meta, sectors: keys.map((k, i) => [...k.split(',').map(Number), vals[i]]) };
    },
    // 다른 땅으로 바꿈. 하던 땅은 버리지 않고 한 덩어리로 남겨 둠
    async replace(meta, sectors) {
      const old = await this.load();
      return new Promise((ok, no) => {
        const t = db.transaction(['sectors', 'meta'], 'readwrite');
        if (old.meta) t.objectStore('meta').put({ ...old, date: new Date().toISOString() }, 'backup-' + old.meta.seed);
        t.objectStore('sectors').clear(); t.objectStore('meta').put(meta, 'game');
        for (const [sx, sy, d] of sectors) t.objectStore('sectors').put(d, sx + ',' + sy);
        t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error);
      });
    },
    save(meta, sectors) { // 한 번에 모두 저장되거나 모두 안 되게
      return new Promise((ok, no) => {
        const t = db.transaction(['sectors', 'meta'], 'readwrite');
        t.objectStore('meta').put(meta, 'game');
        for (const [sx, sy, d] of sectors) t.objectStore('sectors').put(d, sx + ',' + sy);
        t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error);
      });
    }
  }));
}
