# Publishing `ls-exit` (GitHub + npm)

Nothing has been pushed to GitHub or published to npm yet. Follow these exact steps when ready.

## Release a new version

The repository is already on GitHub (`aykutmayali/ls-exit`). `dist/` is committed, so the GitHub Action runs without a build step.

1. Merge the release PR into `main`, then:

```bash
git switch main && git pull
npm test
git tag v0.2.0
git push origin v0.2.0
```

2. Publish to npm so `npx ls-exit` works. The name `ls-exit` was free on 2026-12-08 (`npm view ls-exit` returned 404):

```bash
npm login
npm publish --dry-run
npm publish --access public
```

Use the same version in `package.json`, `src/cli.ts` (`--version`), the git tag, and the Action example in `README.md`.
