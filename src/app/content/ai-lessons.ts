import { Lesson } from './content.types';

/** Only things that happened while building this site and the payment console. */
export const AI_LESSONS: readonly Lesson[] = [
  {
    mistake: 'Coins melted into each other.',
    foundBy: 'I saw it on the screen.',
    now: 'Real physics, and a test that no two coins ever overlap.',
  },
  {
    mistake: 'Saved data could grow without limit.',
    foundBy: 'I asked what happens after many reloads.',
    now: 'Three leaks closed. Memory is measured on every change.',
  },
  {
    mistake: 'A half-empty request crashed the API.',
    foundBy: 'The tests compared the API with the browser version.',
    now: 'Both give the same answer, or nothing is published.',
  },
];
