import { Component } from '@angular/core';
import { BLUEPRINTS } from '../../content/blueprints';

@Component({
  selector: 'app-blueprints',
  template: `
    <section class="band blueprints">
      <h2>One school. Three real systems.</h2>
      <p>The drawings are simulations. These are the systems, with their code and their tests.</p>
      <div class="blueprint-row">
        @for (blueprint of blueprints; track blueprint.system) {
          <article>
            <h3>{{ blueprint.system }}</h3>
            <p class="moment">{{ blueprint.moment }}</p>
            <a class="real-system" [href]="blueprint.url">Open {{ blueprint.system }}</a>
            <details>
              <summary>What it is made of</summary>
              <dl>
                @for (choice of blueprint.choices; track choice.technology) {
                  <div>
                    <dt translate="no">{{ choice.technology }}</dt>
                    <dd>{{ choice.reason }}</dd>
                  </div>
                }
              </dl>
              <p>{{ blueprint.next }}</p>
            </details>
          </article>
        }
      </div>
    </section>
  `,
})
export class Blueprints {
  protected readonly blueprints = BLUEPRINTS;
}
