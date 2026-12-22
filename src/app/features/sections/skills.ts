import { Component, computed, signal } from '@angular/core';
import { SKILLS } from '../../content/skills';

@Component({
  selector: 'app-skills',
  template: `
    <section id="skills" class="band skills">
      <h2>Pick a tool. See where I used it.</h2>
      <ul class="tools">
        @for (skill of skills; track skill.name; let index = $index) {
          <li>
            <button
              type="button"
              translate="no"
              [class.is-planned]="skill.planned"
              [attr.aria-pressed]="index === selected()"
              (click)="selected.set(index)"
            >
              {{ skill.name }}
            </button>
          </li>
        }
      </ul>
      <div class="proof" aria-live="polite">
        @for (skill of shown(); track skill.name) {
          <p>{{ skill.proof }}</p>
        }
      </div>
    </section>
  `,
})
export class Skills {
  protected readonly skills = SKILLS;
  protected readonly selected = signal(0);
  protected readonly shown = computed(() => SKILLS.slice(this.selected(), this.selected() + 1));
}
