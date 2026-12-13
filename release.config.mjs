export default {
  branches: ["main"],
  repositoryUrl: "https://github.com/Imunal/react-fabrio.git",
  tagFormat: "npm-v${version}",
  plugins: [
    "@semantic-release/commit-analyzer",
    "@semantic-release/release-notes-generator",
    [
      "@semantic-release/exec",
      {
        // Publish before semantic-release pushes the tag so a failed upload can be retried.
        prepareCmd:
          "node scripts/prepare-release.mjs ${nextRelease.version} && pnpm --filter './packages/**' -r publish --access public --no-git-checks",
      },
    ],
    [
      "@semantic-release/github",
      { successCommentCondition: false, failCommentCondition: false, releasedLabels: false },
    ],
  ],
};
