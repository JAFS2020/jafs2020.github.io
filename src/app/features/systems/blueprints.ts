import { Component } from '@angular/core';
import { BLUEPRINTS } from '../../content/blueprints';

@Component({
  selector: 'app-blueprints',
  template: `
    <section class="band blueprints">
      <h2>How I would build them</h2>
      <p>The demos are simulations. I am building the full systems one by one.</p>
      <p>
        <a class="live-system" href="https://jafs2020.github.io/payments/">
          The first one is live: a cash register that works without internet
        </a>
      </p>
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
