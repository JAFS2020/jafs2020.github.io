import { Component } from '@angular/core';
import { BLUEPRINTS } from '../../content/blueprints';

@Component({
  selector: 'app-blueprints',
  template: `
    <section class="band blueprints">
      <h2>How I would build them</h2>
      <p>The demos are simulations. The full systems are my next projects.</p>
      <div class="blueprint-row">
        @for (blueprint of blueprints; track blueprint.system) {
          <details>
            <summary>{{ blueprint.system }}</summary>
            <p>{{ blueprint.pattern }}</p>
            <dl>
              @for (choice of blueprint.choices; track choice.technology) {
                <div>
                  <dt translate="no">{{ choice.technology }}</dt>
                  <dd>{{ choice.reason }}</dd>
                </div>
              }
            </dl>
          </details>
        }
      </div>
    </section>
  `,
})
export class Blueprints {
  protected readonly blueprints = BLUEPRINTS;
}
