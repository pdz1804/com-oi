// Tiến độ từng món. Lưu trên máy ngay, và đồng bộ lên kho riêng của người chơi khi trang được mở trong claude.ai.
import type { Mode } from '../data/types.ts';
import type { SavedRun } from './session.ts';
import { nextState, STATES, type DishState, type Score } from './scoring.ts';

export interface DishProgress {
  state: DishState;
  best: { luyen?: number; thi?: number };
  stars: number;
  plays: number;
  last: [Mode, number][];
  missed: Record<string, number>;
  at: string;
}
export interface SaveFile {
  v: 1;
  dishes: Record<string, DishProgress>;
  resume: SavedRun | null;
  opts: { sound: boolean; calm: boolean };
}

const KEY = 'com-oi:v1';
export const emptyDish = (): DishProgress => ({
  state: 'chua-nau',
  best: {},
  stars: 0,
  plays: 0,
  last: [],
  missed: {},
  at: '',
});
const emptyFile = (): SaveFile => ({ v: 1, dishes: {}, resume: null, opts: { sound: true, calm: false } });
const int = (x: unknown, max = 1e6) => Math.min(max, Math.max(0, Math.trunc(Number(x) || 0)));
const isMode = (m: unknown): m is Mode => m === 'hoc' || m === 'luyen' || m === 'thi';

/** Nhận bất cứ thứ gì và trả về tiến độ hợp lệ. */
export function readDish(x: unknown): DishProgress {
  const p = (x && typeof x === 'object' ? x : {}) as Record<string, any>,
    o = emptyDish();
  if (typeof p.state === 'string' && p.state in STATES) o.state = p.state as DishState;
  for (const m of ['luyen', 'thi'] as const) if (Number.isFinite(p.best?.[m])) o.best[m] = int(p.best[m], 100);
  o.stars = int(p.stars, 3);
  o.plays = int(p.plays);
  // Kho đồng bộ không nhận mảng lồng mảng nên điểm gần đây có thể ở dạng "thi:88".
  if (Array.isArray(p.last))
    for (const e of p.last.slice(-10)) {
      const [m, v] = typeof e === 'string' ? e.split(':') : Array.isArray(e) ? e : [];
      if (isMode(m)) o.last.push([m, int(v, 100)]);
    }
  if (p.missed && typeof p.missed === 'object')
    for (const k of Object.keys(p.missed)) if (/^\d+$/.test(k)) o.missed[k] = int(p.missed[k]);
  o.at = typeof p.at === 'string' ? p.at : '';
  return o;
}
/** Gộp hai bản của cùng một món (máy này và máy khác): không bao giờ mất thành tích. */
export function mergeDish(a: DishProgress, b: DishProgress): DishProgress {
  const newer = a.at >= b.at ? a : b,
    best: DishProgress['best'] = {};
  for (const m of ['luyen', 'thi'] as const) {
    const v = Math.max(a.best[m] ?? -1, b.best[m] ?? -1);
    if (v >= 0) best[m] = v;
  }
  return {
    state: STATES[a.state] >= STATES[b.state] ? a.state : b.state,
    best,
    stars: Math.max(a.stars, b.stars),
    plays: Math.max(a.plays, b.plays),
    last: newer.last,
    missed: newer.missed,
    at: newer.at,
  };
}
export function parseFile(raw: string | null): SaveFile {
  const f = emptyFile();
  if (!raw) return f;
  const j = JSON.parse(raw);
  if (j?.v !== 1) throw new Error('khác phiên bản');
  for (const [id, p] of Object.entries(j.dishes ?? {})) f.dishes[id] = readDish(p);
  if (j.resume && typeof j.resume === 'object') f.resume = j.resume;
  f.opts = { sound: j.opts?.sound !== false, calm: j.opts?.calm === true };
  return f;
}

/** Ghi kết quả một ván vào tiến độ. Ván Học không ghi kỷ lục. */
export function applyRun(prev: DishProgress, mode: Mode, r: Score, now: string): DishProgress {
  const p: DishProgress = {
    ...prev,
    best: { ...prev.best },
    missed: { ...prev.missed },
    last: [...prev.last, [mode, r.total] as [Mode, number]].slice(-10),
  };
  p.state = nextState(prev.state, mode, r);
  p.plays++;
  p.at = now;
  if (mode !== 'hoc') {
    p.best[mode] = Math.max(p.best[mode] ?? 0, r.total);
    p.stars = Math.max(p.stars, r.stars);
  }
  for (const i of new Set(r.lines.flatMap((l) => (l.type === 'step' ? [l.step!] : []))))
    p.missed[i] = (p.missed[i] ?? 0) + 1;
  return p;
}

export type SyncState = 'local' | 'cloud' | 'memory';
interface Cloud {
  set(id: string, p: DishProgress): void;
}

export class Store {
  file: SaveFile;
  sync: SyncState = 'local';
  corrupt = false;
  onChange: () => void = () => {};
  private cloud: Cloud | null = null;

  constructor(private readonly ls: Pick<Storage, 'getItem' | 'setItem'> | null = safeStorage()) {
    let raw: string | null = null;
    try {
      raw = ls?.getItem(KEY) ?? null;
      this.file = parseFile(raw);
    } catch {
      // Bản lưu hỏng: cất sang khoá khác rồi bắt đầu mới, không xoá.
      this.file = emptyFile();
      this.corrupt = raw !== null;
      try {
        if (raw) ls?.setItem(`${KEY}:hong`, raw);
      } catch {
        /* hết chỗ lưu */
      }
    }
    if (!ls) this.sync = 'memory';
    else
      globalThis.addEventListener?.('storage', (e) => {
        if ((e as StorageEvent).key === KEY) {
          this.pull();
          this.onChange();
        }
      });
  }
  /** Đọc lại bản trên máy trước khi ghi: một tab khác có thể vừa lưu. */
  private pull() {
    try {
      const raw = this.ls?.getItem(KEY);
      if (!raw) return;
      const f = parseFile(raw);
      for (const [id, p] of Object.entries(f.dishes)) {
        const mine = this.file.dishes[id];
        this.file.dishes[id] = mine ? mergeDish(mine, p) : p;
      }
      this.file.resume = f.resume;
      this.file.opts = f.opts;
    } catch {
      /* bản trên máy hỏng: giữ bản đang có */
    }
  }
  dish(id: string): DishProgress {
    return this.file.dishes[id] ?? emptyDish();
  }
  private write() {
    try {
      this.ls?.setItem(KEY, JSON.stringify(this.file));
    } catch {
      this.sync = this.cloud ? 'cloud' : 'memory';
    }
    this.onChange();
  }
  setResume(run: SavedRun | null) {
    this.pull();
    this.file.resume = run;
    this.write();
  }
  setOpt<K extends keyof SaveFile['opts']>(k: K, v: SaveFile['opts'][K]) {
    this.pull();
    this.file.opts[k] = v;
    this.write();
  }
  record(id: string, mode: Mode, r: Score) {
    this.pull();
    const p = applyRun(this.dish(id), mode, r, new Date().toISOString());
    this.file.dishes[id] = p;
    this.file.resume = null;
    this.write();
    this.cloud?.set(id, p);
    return p;
  }
  private setSync(s: SyncState) {
    if (this.sync !== s) {
      this.sync = s;
      this.onChange();
    }
  }
  /** Tiến độ cả thực đơn, 0-100. */
  percent(ids: string[]): number {
    return Math.round(ids.reduce((a, id) => a + STATES[this.dish(id).state], 0) / ids.length);
  }

  /** Nối với kho riêng của người xem trên claude.ai. Không có thì giữ nguyên bản trên máy. */
  async connect(ids: string[]): Promise<void> {
    const c = (globalThis as any).claude;
    if (!c?.use) return;
    try {
      const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
      const uid = db && user ? await user.id() : null;
      if (!uid) return;
      const col = db.collection(`data/users/${uid}`);
      const pack = (p: DishProgress) => ({
        ...p,
        best: { ...p.best },
        missed: { ...p.missed },
        last: p.last.map(([m, v]) => `${m}:${v}`),
      });
      const queue = new Map<string, DishProgress>();
      let busy = false;
      const drain = async () => {
        if (busy) return;
        busy = true;
        try {
          for (const [id, p] of queue) {
            await col.doc(id).set(pack(p));
            if (queue.get(id) === p) queue.delete(id);
          }
          this.setSync('cloud');
        } catch {
          this.setSync('local');
          setTimeout(() => void drain(), 15000); /* mất mạng: bản trên máy vẫn còn, lát nữa gửi lại */
        } finally {
          busy = false;
        }
        if (queue.size && this.sync === 'cloud') void drain();
      };
      const off = col.onSnapshot(
        (snap: any) => {
          if (snap.metadata?.fromCache) return; // chỉ tin dữ liệu đã đọc thật từ kho
          const remote: Record<string, DishProgress> = {};
          for (const d of snap.docs) if (ids.includes(d.id)) remote[d.id] = readDish(d.data());
          this.pull();
          if (!this.cloud) {
            this.cloud = {
              set: (id, p) => {
                queue.set(id, p);
                void drain();
              },
            };
            this.sync = 'cloud';
          }
          for (const id of ids) {
            const mine = this.file.dishes[id],
              theirs = remote[id];
            if (theirs) this.file.dishes[id] = mine ? mergeDish(mine, theirs) : theirs;
            // Kho thiếu gì so với bản đã gộp thì gửi lên, kể cả khi máy khác vừa ghi đè.
            if (mine && JSON.stringify(theirs) !== JSON.stringify(this.file.dishes[id]))
              this.cloud!.set(id, this.file.dishes[id]!);
          }
          this.write();
        },
        () => {
          /* đọc lỗi: giữ bản trên máy */
        },
      );
      void off;
    } catch {
      /* không có kho: giữ bản trên máy */
    }
  }
}
function safeStorage(): Storage | null {
  try {
    const s = globalThis.localStorage;
    s.setItem('com-oi:thu', '1');
    s.removeItem('com-oi:thu');
    return s;
  } catch {
    return null;
  }
}
