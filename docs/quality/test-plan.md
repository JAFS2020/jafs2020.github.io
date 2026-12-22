# Test plan

| Level         | What it checks                                               | Where              |
| ------------- | ------------------------------------------------------------ | ------------------ |
| Rules         | No payment lost, no seat repeated, no request without answer | `src/app/domain`   |
| Physics       | Flights, bounces and piles, including that nothing overlaps  | `src/app/features` |
| Documents     | Stories have a proof and links work                          | `scripts`          |
| Browser       | Whole journeys on desktop and mobile                         | `e2e`              |
| Accessibility | axe on the 3D and the flat versions                          | `e2e`              |

`npm run verify` runs everything, on your computer and on each push.

## Performance results

Processor use of one core, measured on 22 December 2026 without a graphics card:

| Drawing       | On screen | Off screen |
| ------------- | --------- | ---------- |
| Modernization | 10%       | 0%         |
| Enrollment    | 11%       | 0%         |

The first load is about 58 kB compressed, without fonts and 3D. The build fails if it passes 240 kB before compression.

## Not covered

Safari and Firefox are not in the automatic tests.
