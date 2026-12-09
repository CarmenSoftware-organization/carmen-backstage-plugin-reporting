# carmen-backstage-plugin-reporting

Reporting plugin for [Carmen Blue Backstage](https://github.com/CarmenSoftware-organization/carmen-backstage).

Works like a WordPress plugin: production Backstage installs it from a signed `.zip` uploaded on
**/backstage/plugins** (no host rebuild); for development the host mounts this repo as a git submodule.

## Install (production)

From the host checkout: bump `version` in `plugin.ts`, push this repo, then

```bash
bun run plugin:pack reporting     # → dist/plugins/carmen-backstage-plugin-reporting-<version>.zip (signed)
```

Upload the zip on **/backstage/plugins** as a super admin, turn it on, and reload.

## Develop in the host (submodule)

```bash
git submodule add https://github.com/CarmenSoftware-organization/carmen-backstage-plugin-reporting.git src/plugins/reporting
```

The plugin imports the host only through `@carmen/backstage-plugin-sdk` (`/ui`, `/hooks`, `/api`,
`/utils`, `/types`, …), which the host maps to its `src/sdk/` — see the host's `docs/plugin-sdk.md`.
Keep the mount path `src/plugins/reporting` (the host's `.gitmodules` and `bundled.ts` use it).

Then register it in the host's `src/plugins/bundled.ts` (and its `i18n` in `bundledCatalogs.ts`, if it has one).

## Routes

- `/report-form-groups`
- `/report-templates`
- `/report-templates/new`
- `/report-templates/:id/edit`

## Feature flags

`report_templates`, `report_form_groups` — switch at `/backstage/features` (`active` / `inactive` / `hide`).

## Report designer

`carmenReportDesigner/` is the in-tree Carmen Report Designer / Viewer and the pure-TS engine.
From the host root: `bun run check:report-engine` (pagination vs frozen goldens) and
`bun run build:report-render -- --out ../micro-report/report-render` for micro-report.

## Build, test

This repo does not build or test on its own. Work inside the host's submodule folder and run
`bun run typecheck`, `bun run lint` and `bun run test` from the host root. Commit and push here
first, then commit the new submodule pointer in the host.

Rules for plugins: see `src/plugins/README.md` in the host.

Dashboard Templates (`/dashboard-templates`) moved to its own plugin, `carmen-backstage-plugin-dashboard-templates`, in 1.2.0.
