import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { EARLIER_JOBS, EDUCATION, RECENT_JOBS } from '../../content/experience';

@Component({
  imports: [NgTemplateOutlet],
  selector: 'app-experience',
  template: `
    <section id="experience" class="band experience">
      <h2>Nine clients. Real systems.</h2>
      <ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: recent }" />
      <details>
        <summary>Earlier work and education</summary>
        <ng-container
          [ngTemplateOutlet]="list"
          [ngTemplateOutletContext]="{ $implicit: earlier }"
        />
        <p>{{ education }}</p>
      </details>
    </section>

    <ng-template #list let-jobs>
      <ol class="jobs">
        @for (job of jobs; track job.sector) {
          <li>
            <h3>{{ job.sector }}</h3>
            <p class="job-headline">{{ job.headline }}</p>
            <p>
              {{ job.role }}, <span translate="no">{{ job.company }}</span><br />{{ job.years }}
            </p>
          </li>
        }
      </ol>
    </ng-template>
  `,
})
export class Experience {
  protected readonly recent = RECENT_JOBS;
  protected readonly earlier = EARLIER_JOBS;
  protected readonly education = EDUCATION;
}
