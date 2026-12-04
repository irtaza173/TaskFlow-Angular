import { Component, inject, signal, viewChild } from '@angular/core';
import { CdkDrag, CdkDragDrop, CdkDragPlaceholder, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { FormsModule } from '@angular/forms';
import { BoardStore, COLUMNS, ColumnId, Priority, Task } from './board.store';
import { TaskCard } from './task-card';
import { TaskDialog, TaskDialogResult } from './task-dialog';

@Component({
  selector: 'app-root',
  imports: [CdkDropListGroup, CdkDropList, CdkDrag, CdkDragPlaceholder, FormsModule, TaskCard, TaskDialog],
  templateUrl: './app.html',
})
export class App {
  protected readonly store = inject(BoardStore);
  protected readonly columns = COLUMNS;
  protected readonly priorities: (Priority | 'all')[] = ['all', 'high', 'medium', 'low'];

  protected readonly editing = signal<Task | null>(null);
  protected readonly dialogColumn = signal<ColumnId>('backlog');
  private readonly dialog = viewChild.required(TaskDialog);

  protected openNew(column: ColumnId = 'backlog'): void {
    this.editing.set(null);
    this.dialogColumn.set(column);
    // Let the inputs propagate before showing the dialog.
    queueMicrotask(() => this.dialog().open());
  }

  protected openEdit(task: Task): void {
    this.editing.set(task);
    this.dialogColumn.set(this.store.columnOf(task.id) ?? 'backlog');
    queueMicrotask(() => this.dialog().open());
  }

  protected onSaved({ column, task }: TaskDialogResult): void {
    if (task.id) {
      this.store.update(task as Task);
      if (this.store.columnOf(task.id) !== column) this.store.move(task.id, column, null);
    } else {
      this.store.add(column, task);
    }
  }

  protected confirmRemove(task: Task): void {
    if (confirm(`Delete "${task.title}"?`)) this.store.remove(task.id);
  }

  protected drop(event: CdkDragDrop<Task[], Task[], Task>, to: ColumnId): void {
    const visibleTarget = event.container.data.filter((t) => t.id !== event.item.data.id);
    const before = visibleTarget[event.currentIndex]?.id ?? null;
    this.store.move(event.item.data.id, to, before);
  }

  protected toggleTag(tag: string): void {
    this.store.tagFilter.update((t) => (t === tag ? null : tag));
  }

  protected clearFilters(): void {
    this.store.search.set('');
    this.store.priorityFilter.set('all');
    this.store.tagFilter.set(null);
  }
}
