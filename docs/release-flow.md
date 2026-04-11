# Release Flow

## Branch policy
- `dev`: implementation branch for current intervention work
- `prod`: release branch for live deployments

## Commands
- `npm run release`
  - runs a production build first
  - reads the current git branch
  - deploys preview if branch is not `prod`
  - deploys production if branch is `prod`, `production`, `main`, or `master`

## Operating rule
1. build and test on `dev`
2. merge `dev` into `prod`
3. check out `prod`
4. run `npm run release`

## Why this is better than the previous iteration
- previous deployments were workspace pushes without branch discipline
- this flow ties deployment mode to branch intent
- it reduces accidental production pushes from unfinished work
