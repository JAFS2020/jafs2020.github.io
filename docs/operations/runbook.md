# Runbook

## Publish

Push to `main`. GitHub Actions checks everything and publishes only if it all passes.

## Go back to a previous version

1. Run `git revert <commit>` and push.
2. Faster: in **Actions**, open the last good run and choose **Re-run all jobs**.

## Failures

| Symptom                      | Do                                               |
| ---------------------------- | ------------------------------------------------ |
| The site does not change     | Open **Actions** and fix the check that failed   |
| `npm audit` stops the build  | Update that package. Do not silence the warning  |
| `check:docs` fails           | Update the story or the link that it names       |
| The 3D scene does not appear | Expected without WebGL 2 or with "Reduce motion" |

## Every month

Merge the Dependabot updates that pass the checks. Update Angular and TypeScript together, with `ng update`.
