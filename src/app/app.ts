import { Component, signal } from '@angular/core';
import { PROFILE } from './content/profile';
import { Scene } from './features/scene/scene';
import { AiWork } from './features/sections/ai-work';
import { CodeTour } from './features/sections/code-tour';
import { Experience } from './features/sections/experience';
import { Skills } from './features/sections/skills';
import { canShow3d } from './features/story/can-show-3d';
import { Story } from './features/story/story';
import { Blueprints } from './features/systems/blueprints';
import { EnrollmentDemo } from './features/systems/enrollment-demo';
import { MigrationDemo } from './features/systems/migration-demo';

@Component({
  imports: [
    AiWork,
    Blueprints,
    CodeTour,
    EnrollmentDemo,
    Experience,
    MigrationDemo,
    Scene,
    Skills,
    Story,
  ],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  protected readonly profile = PROFILE;
  protected readonly is3d = signal(canShow3d());
}
