import { Component, computed, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Task, today } from './board.store';

@Component({
  selector: 'tf-task-card',
  imports: [DatePipe],
  template: `
    <article class="card" [class]="'prio-' + task().priority" (dblclick)="edit.emit(task())">
      <header>
        <span class="prio">{{ task().priority }}</span>
        <span class="card-actions">
          <button class="icon" (click)="edit.emit(task())" aria-label="Edit task">✎</button>
          <button class="icon" (click)="remove.emit(task())" aria-label="Delete task">✕</button>
        </span>
      </header>
      <h3 [class.struck]="done()">{{ task().title }}</h3>
      @if (task().description) {
        <p>{{ task().description }}</p>
      }
      <footer>
        <span class="tags">
          @for (tag of task().tags; track tag) {
            <button class="tag" (click)="tagClick.emit(tag)">#{{ tag }}</button>
          }
        </span>
        @if (task().due; as due) {
          <span class="due" [class.overdue]="overdue()" [class.soon]="dueSoon()">
            📅 {{ due | date: 'MMM d' }}
          </span>
        }
      </footer>
    </article>
  `,
})
export class TaskCard {
  readonly task = input.required<Task>();
  readonly done = input(false);
  readonly edit = output<Task>();
  readonly remove = output<Task>();
  readonly tagClick = output<string>();

  protected readonly overdue = computed(() => !this.done() && !!this.task().due && this.task().due! < today());
  protected readonly dueSoon = computed(() => {
    const due = this.task().due;
    if (this.done() || !due || this.overdue()) return false;
    const inTwoDays = new Date();
    inTwoDays.setDate(inTwoDays.getDate() + 2);
    return due <= inTwoDays.toISOString().slice(0, 10);
  });
}
