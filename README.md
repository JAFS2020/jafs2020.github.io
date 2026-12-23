# Portfolio of Jose Fretel

**Live site:** https://jafs2020.github.io

An interactive portfolio for a .NET and full stack developer. Visitors meet a small 3D payment platform that stays calm when one part sleeps, send a whole school to an exam and replace an old system piece by piece. Each demo runs on a small, tested model and opens its real system: [Payments](https://github.com/JAFS2020/payments), [Exams with AI](https://github.com/JAFS2020/exams) and [Modernization](https://github.com/JAFS2020/modernization).

The site is static. It has no server, database, login, cookies or third-party scripts.

## Run it

Requires Node.js 24 and Google Chrome (for the browser tests).

```bash
npm ci
npm start        # http://localhost:4200
npm run verify   # format, lint, unit tests, build and browser tests
```

## Structure

| Folder             | Responsibility                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `src/app/domain`   | Payments, exam and migration rules in plain TypeScript. It cannot import Angular or Three.js |
| `src/app/content`  | Everything the page says: profile, skills, projects, experience                              |
| `src/app/features` | The 3D story, its flat fallback, the systems and the page sections                           |
| `src/styles`       | Global styles, which allow a content policy without inline code                              |
| `docs`             | Architecture and decision records                                                            |

## Update the content

- **New skill:** add one line to `src/app/content/skills.ts`.
- **New system:** edit `src/app/content/blueprints.ts`.
- **Code shown on the page:** choose real excerpts in `scripts/generate-code-tour.mjs`. The build fails if one no longer exists.
- **GitHub link:** set `githubUser` in `src/app/content/profile.ts`.

No component changes are needed.

## 3D and accessibility

Three.js loads after the text. Visitors who prefer less motion, or whose browser has no WebGL 2, get a flat version with the same model and controls. The canvas is decorative: every action is also a button.

## Performance budget

- The build fails if the first load passes 240 kB before compression.
- 3D code loads on its own, after the text.
- Nothing is drawn while the scene is still, out of view or in a hidden tab. After 30 seconds without a visitor, the simulation rests.
- Slow devices draw fewer pixels. Visitors who save data get the flat version.

## Translation

The site is written in English and works with the translator built into the browser. Mark names, technologies and changing values with `translate="no"`. Render a label that changes as a whole element inside `@if`. A browser test checks this.

## Publish

GitHub Pages uses **GitHub Actions** as its source. Each push to `main` is checked and then published. A failed check stops it.

## Documentation

User stories with their proofs, design, test plan, threat model and runbook: [start here](docs/README.md).
