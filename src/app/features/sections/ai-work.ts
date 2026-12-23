import { Component } from '@angular/core';
import { AI_LESSONS } from '../../content/ai-lessons';

@Component({
  selector: 'app-ai-work',
  template: `
    <section id="ai" class="band ai-work">
      <h2>AI writes fast. I decide what stays.</h2>
      <p>
        I build with Claude. I set the goal, question the result and let tests have the last word.
      </p>
      <h3>Three mistakes that did not reach you</h3>
      <ul>
        @for (lesson of lessons; track lesson.mistake) {
          <li>
            <h4>{{ lesson.mistake }}</h4>
            <p>{{ lesson.foundBy }}</p>
            <p class="ai-now">{{ lesson.now }}</p>
          </li>
        }
      </ul>
    </section>
  `,
})
export class AiWork {
  protected readonly lessons = AI_LESSONS;
}
