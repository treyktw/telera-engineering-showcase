# Publication Checklist

Use this before pushing the showcase to GitHub.

- Confirm no copied customer, broker, driver, or carrier records are present.
- Confirm all PDF fixtures are synthetic or explicitly approved for public use.
- Confirm `.env`, deployment, queue, database, provider, and billing files are absent.
- Run:

```bash
rg -n "secret|token|password|api[_-]?key|customer|email|phone|convex|stripe|aws|s3|database|redis|rabbitmq" .
gitleaks detect --no-git
```

- Review every match manually. Some terms may be harmless domain words, but do
  not publish until every match is understood.
- Create a fresh public repository with no private monorepo history.
