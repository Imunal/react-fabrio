---
title: "Releasing packages"
description: "Automatic npm releases from main, shared versions and CI authentication."
---

The CI workflow publishes the five library packages from `packages/` with one shared version: core, Fabric, React, UI and Three. The root package, playground and documentation app remain private.

## Configure npm access

For the first publication, add an Actions secret named `NPM_TOKEN` in the GitHub repository. Use an npm granular access token with **Read and write (publish and stage)** permission for the `@react-fabrio` scope, including creating the packages, and explicitly enable **Bypass two-factor authentication**. A token that passes `npm whoami` can still fail publication with `ERR_PNPM_OTP_NON_INTERACTIVE` when this option is disabled. Renew it before it expires. See [npm access token configuration](https://docs.npmjs.com/creating-and-viewing-access-tokens/).

The workflow supplies this secret as `NODE_AUTH_TOKEN` through the registry configuration created by `actions/setup-node`. GitHub tags and releases use the job's `GITHUB_TOKEN` with `contents: write`. No separate GitHub token is needed.

For subsequent publications, configure a [Trusted Publisher](https://docs.npmjs.com/trusted-publishers/) on each of the five npm packages: GitHub owner `Imunal`, repository `react-fabrio`, workflow filename `ci.yml`, and no environment name (the publish job does not use an environment). Allow direct publishing. The publish job grants `id-token: write`, allowing pnpm to authenticate through OIDC. After all packages use trusted publishing, remove `NPM_TOKEN`. Granting the workflow permission alone does not configure trust on npm.

Semantic-release does not run `npm whoami` as a precondition because that command does not validate OIDC publication access. npm checks publication access when pnpm publishes. Local `pnpm release` cannot use the GitHub runner's OIDC identity and needs a valid npm token or interactive authentication.

## Choose commit messages

Semantic-release uses Conventional Commits to determine the next version:

| Commit                                           | Release    |
| ------------------------------------------------ | ---------- |
| `fix: correct image cropping`                    | Patch      |
| `feat: add a product option`                     | Minor      |
| A commit with a `BREAKING CHANGE:` footer        | Major      |
| Only documentation, tests or maintenance commits | No release |

Use these conventions in the final commit message on `main`, including the squash commit when merging a pull request. npm releases use `npm-v…` tags. The `npm-v0.0.0` baseline starts the published version history at `0.0.1` for the first patch.

## What CI publishes

The `publish` job runs automatically for pushes to `main` after `validate`, `e2e` and `docs` pass. Pull requests and manual workflow dispatches do not publish. Release jobs run one at a time.

The job installs the locked dependencies and builds the library packages. Its separate **Publish packages and create GitHub release** step runs `pnpm release`. Semantic-release checks GitHub access, analyzes commits and generates release notes. When a release is needed, it sets every public library package to the new version and publishes through pnpm. After npm publication succeeds, semantic-release creates the tag and GitHub release.

Workspace dependencies become registry versions during packing. The optional Three peer uses `workspace:^`, so its published range follows the release version too. Version changes happen in the CI checkout and are not committed back to the repository; tags and published manifests record the released versions.

`pnpm release:dry-run` previews the release decision and notes without publishing or changing versions. It still checks GitHub access and requires a GitHub token; it does not validate npm publication access. Use a checkout of `main` with full Git history.

## Recover from a partial publication

If npm publication fails, inspect the job logs and npm before rerunning the failed job for the same commit. Recursive publishing skips package versions already on npm, so the retry can complete a partial publication at the same version.

If the tag was created and the GitHub release failed, confirm that all five versions are available on npm. Then create the missing GitHub release from that tag using the notes from the failed run.

Do not remove a tag or reuse a version to change files that have already reached npm.
