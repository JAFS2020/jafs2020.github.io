import { Component, computed, input } from '@angular/core';
import { Box, Point, facesOf } from './isometric';

@Component({
  selector: '[appBuilding]',
  template: `
    @for (faces of drawn(); track $index) {
      <svg:polygon class="face-left" [attr.points]="faces.left" />
      <svg:polygon class="face-right" [attr.points]="faces.right" />
      <svg:polygon class="face-top" [attr.points]="faces.top" />
    }
  `,
})
export class Building {
  readonly boxes = input.required<readonly Box[]>();
  readonly at = input<Point>({ x: 0, y: 0 });
  protected readonly drawn = computed(() => this.boxes().map((box) => facesOf(this.at(), box)));
}
