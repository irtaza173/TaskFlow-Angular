import { Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { COLUMNS, ColumnId, Priority, Task } from './board.store';

export interface TaskDialogResult {
  column: ColumnId;
  task: Omit<Task, 'id' | 'createdAt'> & { id?: string; createdAt?: string };
}

/** Create/edit form shown in a native <dialog> (focus trap and Esc handling for free). */
@Component({
  selector: 'tf-task-dialog',
  imports: [FormsModule],
  template: `
    <dialog #dlg (close)="closed.emit()" (click)="backdropClose($event)">
      <form (ngSubmit)="submit()" #f="ngForm">
        <h2>{{ editing() ? 'Edit task' : 'New task' }}</h2>

        <label>Title
          <input name="title" [(ngModel)]="title" required maxlength="120" autofocus placeholder="What needs doing?" />
        </label>
        <label>Description
          <textarea name="description" [(ngModel)]="description" rows="3" maxlength="1000"></textarea>
        </label>

        <div class="row">
          <label>Column
            <select name="column" [(ngModel)]="column">
              @for (c of columns; track c.id) { <option [value]="c.id">{{ c.title }}</option> }
            </select>
          </label>
          <label>Priority
            <select name="priority" [(ngModel)]="priority">
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
          <label>Due
            <input type="date" name="due" [(ngModel)]="due" />
          </label>
        </div>

        <label>Tags <small>(comma separated)</small>
          <input name="tags" [(ngModel)]="tags" placeholder="api, ui" />
        </label>

        <menu>
          <button type="button" class="ghost" (click)="dlg.close()">Cancel</button>
          <button type="submit" class="primary" [disabled]="f.invalid">{{ editing() ? 'Save' : 'Add task' }}</button>
        </menu>
      </form>
    </dialog>
  `,
})
export class TaskDialog {
  readonly columns = COLUMNS;

  /** Task to edit, or null to create. */
  readonly editing = input<Task | null>(null);
  readonly initialColumn = input<ColumnId>('backlog');
  readonly saved = output<TaskDialogResult>();
  readonly closed = output<void>();

  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  protected title = '';
  protected description = '';
  protected column: ColumnId = 'backlog';
  protected priority: Priority = 'medium';
  protected due = '';
  protected tags = '';
  private readonly isOpen = signal(false);

  constructor() {
    effect(() => {
      const t = this.editing();
      this.title = t?.title ?? '';
      this.description = t?.description ?? '';
      this.priority = t?.priority ?? 'medium';
      this.due = t?.due ?? '';
      this.tags = t?.tags.join(', ') ?? '';
      this.column = this.initialColumn();
    });
  }

  open(): void {
    this.dlg().nativeElement.showModal();
    this.isOpen.set(true);
  }

  protected submit(): void {
    const base = this.editing();
    this.saved.emit({
      column: this.column,
      task: {
        ...(base ? { id: base.id, createdAt: base.createdAt } : {}),
        title: this.title.trim(),
        description: this.description.trim(),
        priority: this.priority,
        due: this.due || null,
        tags: [...new Set(this.tags.split(',').map((s) => s.trim().toLowerCase().replace(/^#/, '')).filter(Boolean))],
      },
    });
    this.dlg().nativeElement.close();
  }

  protected backdropClose(e: MouseEvent): void {
    if (e.target === this.dlg().nativeElement) this.dlg().nativeElement.close();
  }
}
