import { DestroyRef, ElementRef, inject } from '@angular/core';

/** Repeats an action only while the component is on screen. Call it in a constructor. */
export function everyVisibleTick(milliseconds: number, action: () => void): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  let isVisible = false;
  const observer = new IntersectionObserver(([entry]) => {
    isVisible = entry?.isIntersecting ?? false;
  });
  observer.observe(host);
  const timer = setInterval(() => {
    if (isVisible && !document.hidden) action();
  }, milliseconds);
  inject(DestroyRef).onDestroy(() => {
    clearInterval(timer);
    observer.disconnect();
  });
}
