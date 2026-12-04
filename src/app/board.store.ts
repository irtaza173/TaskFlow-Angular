import { Injectable, computed, effect, signal } from '@angular/core';

export type ColumnId = 'backlog' | 'progress' | 'review' | 'done';
export type Priority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  tags: string[];
  due: string | null; // yyyy-mm-dd
  createdAt: string;
}

export type Board = Record<ColumnId, Task[]>;

export const COLUMNS: { id: ColumnId; title: string; emoji: string }[] = [
  { id: 'backlog', title: 'Backlog', emoji: '🗂️' },
  { id: 'progress', title: 'In progress', emoji: '⚡' },
  { id: 'review', title: 'Review', emoji: '🔍' },
  { id: 'done', title: 'Done', emoji: '✅' },
];

const STORAGE_KEY = 'taskflow:v1';
const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export const today = () => new Date().toISOString().slice(0, 10);

/**
 * Single source of truth for the board. State is a signal; every view is a computed;
 * an effect persists to localStorage on change.
 */
@Injectable({ providedIn: 'root' })
export class BoardStore {
  private readonly board = signal<Board>(load());

  readonly search = signal('');
  readonly priorityFilter = signal<Priority | 'all'>('all');
  readonly tagFilter = signal<string | null>(null);

  /** Columns after search and filters are applied, in board order. */
  readonly visible = computed<Board>(() => {
    const q = this.search().trim().toLowerCase();
    const p = this.priorityFilter();
    const tag = this.tagFilter();
    const match = (t: Task) =>
      (!q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)) &&
      (p === 'all' || t.priority === p) &&
      (!tag || t.tags.includes(tag));

    const b = this.board();
    return {
      backlog: b.backlog.filter(match),
      progress: b.progress.filter(match),
      review: b.review.filter(match),
      done: b.done.filter(match),
    };
  });

  readonly isFiltered = computed(
    () => !!this.search().trim() || this.priorityFilter() !== 'all' || this.tagFilter() !== null,
  );

  readonly allTags = computed(() =>
    [...new Set(Object.values(this.board()).flat().flatMap((t) => t.tags))].sort(),
  );

  readonly stats = computed(() => {
    const b = this.board();
    const all = Object.values(b).flat();
    const open = all.filter((t) => !b.done.includes(t));
    return {
      total: all.length,
      done: b.done.length,
      overdue: open.filter((t) => t.due && t.due < today()).length,
      progress: all.length ? Math.round((b.done.length / all.length) * 100) : 0,
    };
  });

  constructor() {
    effect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(this.board())));
  }

  columnOf(id: string): ColumnId | undefined {
    const b = this.board();
    return (Object.keys(b) as ColumnId[]).find((c) => b[c].some((t) => t.id === id));
  }

  add(column: ColumnId, draft: Omit<Task, 'id' | 'createdAt'>): void {
    const task: Task = { ...draft, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    this.board.update((b) => ({ ...b, [column]: [task, ...b[column]] }));
  }

  update(task: Task): void {
    this.board.update((b) => mapColumns(b, (list) => list.map((t) => (t.id === task.id ? task : t))));
  }

  remove(id: string): void {
    this.board.update((b) => mapColumns(b, (list) => list.filter((t) => t.id !== id)));
  }

  /**
   * Moves a task so it sits just before `beforeId` in `to` (or at the end when null).
   * Working with ids rather than indexes keeps drag-and-drop correct while filters hide cards.
   */
  move(id: string, to: ColumnId, beforeId: string | null): void {
    this.board.update((b) => {
      const task = Object.values(b).flat().find((t) => t.id === id);
      if (!task) return b;
      const next = mapColumns(b, (list) => list.filter((t) => t.id !== id));
      const target = [...next[to]];
      const at = beforeId ? target.findIndex((t) => t.id === beforeId) : -1;
      target.splice(at === -1 ? target.length : at, 0, task);
      return { ...next, [to]: target };
    });
  }

  sortByPriority(column: ColumnId): void {
    this.board.update((b) => ({
      ...b,
      [column]: [...b[column]].sort(
        (x, y) => PRIORITY_RANK[x.priority] - PRIORITY_RANK[y.priority] || (x.due ?? '9').localeCompare(y.due ?? '9'),
      ),
    }));
  }

  clearDone(): void {
    this.board.update((b) => ({ ...b, done: [] }));
  }

  resetToSample(): void {
    this.board.set(sampleBoard());
  }
}

function mapColumns(b: Board, fn: (list: Task[]) => Task[]): Board {
  return { backlog: fn(b.backlog), progress: fn(b.progress), review: fn(b.review), done: fn(b.done) };
}

function load(): Board {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Board;
  } catch {
    /* corrupted storage: fall through to the sample board */
  }
  return sampleBoard();
}

function sampleBoard(): Board {
  const d = (days: number) => {
    const x = new Date();
    x.setDate(x.getDate() + days);
    return x.toISOString().slice(0, 10);
  };
  const t = (title: string, priority: Priority, tags: string[], due: number | null, description = ''): Task => ({
    id: crypto.randomUUID(),
    title,
    description,
    priority,
    tags,
    due: due === null ? null : d(due),
    createdAt: new Date().toISOString(),
  });

  return {
    backlog: [
      t('Add refresh-token rotation', 'medium', ['api', 'security'], 10, 'Rotate on every use and detect reuse.'),
      t('Dark mode', 'low', ['ui'], null),
      t('Export board as CSV', 'low', ['feature'], 21),
    ],
    progress: [
      t('Appointment booking API', 'high', ['api', 'dotnet'], 2, 'Double-booking guard with a filtered unique index.'),
      t('Patient dashboard (Angular)', 'medium', ['ui', 'angular'], 5),
    ],
    review: [t('RabbitMQ order events', 'high', ['microservices'], -1, 'OrderPlaced → StockReserved / StockRejected.')],
    done: [t('Set up CI pipeline', 'medium', ['devops'], -3), t('JWT auth with roles', 'high', ['security', 'api'], -6)],
  };
}
