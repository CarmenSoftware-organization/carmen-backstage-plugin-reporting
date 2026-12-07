# carmen-backstage-plugin-reporting

Reporting plugin for [Carmen Blue Backstage](https://github.com/CarmenSoftware-organization/carmen-backstage).

Works like a WordPress plugin: the Backstage host mounts this repo as a git submodule and
registers `plugin.ts` in `src/plugins/registry.ts`.

## Install in the host

```bash
git submodule add https://github.com/CarmenSoftware-organization/carmen-backstage-plugin-reporting.git src/plugins/reporting
```

The mount path must be exactly `src/plugins/reporting`: the plugin imports core
(`components/`, `hooks/`, `utils/`, `services/`, `shared/`, `i18n`) by relative path from there.

Then add `import plugin from './reporting/plugin';` to `INSTALLED_PLUGINS` in `src/plugins/registry.ts`.

## Routes

- `/report-form-groups`
- `/report-templates`
- `/report-templates/new`
- `/report-templates/:id/edit`
- `/dashboard-templates`

## Feature flags

`report_templates`, `report_form_groups`, `dashboard_templates` — switch at `/backstage/features` (`active` / `inactive` / `hide`).

## Report designer

`carmenReportDesigner/` is the in-tree Carmen Report Designer / Viewer and the pure-TS engine.
From the host root: `bun run check:report-engine` (pagination vs frozen goldens) and
`bun run build:report-render -- --out ../micro-report/report-render` for micro-report.

## Develop

This repo does not build or test on its own. Work inside the host's submodule folder and run
`bun run typecheck`, `bun run lint` and `bun run test` from the host root. Commit and push here
first, then commit the new submodule pointer in the host.

Rules for plugins: see `src/plugins/README.md` in the host.
