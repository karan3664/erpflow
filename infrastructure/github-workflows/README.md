# GitHub Actions (optional)

These workflow templates are kept outside `.github/` so they do not block pushes to restricted GitHub Enterprise environments.

To enable CI on **GitHub.com**, copy into `.github/workflows/`:

```bash
mkdir -p .github/workflows
cp infrastructure/github-workflows/ci.yml .github/workflows/
cp infrastructure/github-workflows/deploy.yml .github/workflows/
```

Then commit and push.
