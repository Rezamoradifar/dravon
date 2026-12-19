# Black landing page and user panel

The English and Persian dashboards share the landing page’s black and silver palette. The new panel defaults to dark mode and remembers an explicit choice of light mode. The account page shows wallet search, round information and links to history and genealogy. The network page retains the active window and omits the Factory row. Chart colors, navigation, shared controls and the mobile menu use the new theme.

## Digital typography and growth

Oxanium and Noto Kufi Arabic are served locally with their OFL licenses. Green arrows mark increases against the preceding available adjacent round. The ticker uses its 24-hour change. A missing baseline, skipped round or unchanged reading receives no growth marker. The installer checks the supported V8 panel sources and serves both fonts during staging before switching releases.

## Update an existing release

Use a clean, separate checkout of the reviewed commit. Run the installer as the account that manages the existing website in PM2. Replace EXPECTED_HOST with the short hostname and APP_ROOT with the absolute application directory. The PM2 app name must match the directory name.

```bash
bash scripts/install-black.sh check EXPECTED_HOST APP_ROOT
bash scripts/install-black.sh apply EXPECTED_HOST APP_ROOT
```

The check validates the host, release layout, shared environment and data links, PM2 process, available storage, file checksums and supported source files. It leaves the running site in place. If the check reports an unrecognized file, compare the installed source against this release before proceeding.

If the installation has a customized `StatCard`, the installer keeps the local component for the general dashboard and stages the verified digital card separately for the round and account views. It stops before activation if the separate filename is already in use by different code. The message `Keeping the installed StatCard` confirms this compatibility mode.

Apply repeats those checks and stages a copy of the active version. It supports the original V8 and Aurora layouts and the earlier Black landing page. It keeps the installed wallet connector, dependencies, contract addresses, data and transaction handlers. It builds the staged site and verifies local routes and artwork before it switches the current symlink and reloads the website. It checks the active site again on port 3000. No wallet signature is required.

## Restore the previous version

An unsuccessful activation triggers an attempt to restore the previous release. Check the last message printed in the terminal. To restore the saved version manually while the new panel is active, run this command from the same checkout.

```bash
bash scripts/install-black.sh rollback EXPECTED_HOST APP_ROOT
```
