# Black landing release

This branch is based on the V8 dashboard. It includes a bilingual landing page, six product cards and a dashboard that shows the active window without the Factory row. The UI update does not deploy contracts or change wallet operations.

## Updating an existing installation

Use a separate, clean checkout of this branch. Run the commands as the account that owns the existing website process in PM2. Supply the intended machine's short hostname and the absolute application directory. The PM2 application name must match the directory name.

```bash
bash scripts/install-black.sh check EXPECTED_HOST APP_ROOT
bash scripts/install-black.sh apply EXPECTED_HOST APP_ROOT
```

The check validates the local release layout, shared environment and data links, current PM2 process, existing page, dashboard and available disk space. Apply repeats the checks and builds a new release using the installed dependencies. It copies only the landing files and assets from this checkout and removes the Factory row from the staged dashboard. It checks the page, assets and product paths on a temporary local port before switching the current release and reloading the web process.

An unsuccessful activation triggers an attempt to restore the previous release. Look for the final status in the terminal. To restore the saved previous version manually while Black is active, run the following command from the same checkout.

```bash
bash scripts/install-black.sh rollback EXPECTED_HOST APP_ROOT
```
