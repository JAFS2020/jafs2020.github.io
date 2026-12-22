import { Component, computed, signal } from '@angular/core';
import { CODE_TOUR } from '../../content/code-tour.generated';
import { PROFILE } from '../../content/profile';

@Component({
  selector: 'app-code-tour',
  template: `
    <section id="code" class="band code">
      <h2>Read the code behind this page</h2>
      <div class="code-layout">
        <ul class="code-list">
          @for (sample of samples; track sample.title; let index = $index) {
            <li>
              <button
                type="button"
                [attr.aria-pressed]="index === selected()"
                (click)="selected.set(index)"
              >
                {{ sample.title }}
              </button>
            </li>
          }
        </ul>
        @for (sample of shown(); track sample.title) {
          <figure translate="no">
            <figcaption>
              @if (repositoryUrl) {
                <a
                  [href]="repositoryUrl + '/blob/main/' + sample.path"
                  target="_blank"
                  rel="noopener noreferrer"
                  >{{ sample.path }}</a
                >
              } @else {
                {{ sample.path }}
              }
            </figcaption>
            <!-- A scrolling area must be reachable with the keyboard. -->
            <pre
              tabindex="0"
              role="region"
              [attr.aria-label]="sample.path"
            ><code>@for (line of sample.lines; track $index) {<span class="line">@for (token of line; track $index) {<span [class]="'token-' + token[0]">{{ token[1] }}</span>}
</span>}</code></pre>
          </figure>
        }
      </div>
    </section>
  `,
  preserveWhitespaces: true,
})
export class CodeTour {
  protected readonly samples = CODE_TOUR;
  protected readonly selected = signal(0);
  protected readonly shown = computed(() => CODE_TOUR.slice(this.selected(), this.selected() + 1));
  protected readonly repositoryUrl = PROFILE.githubUser
    ? `https://github.com/${PROFILE.githubUser}/${PROFILE.repository}`
    : null;
}
