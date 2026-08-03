# Vrind v0.2.0 Baseline

Recorded on 2026-08-03 before the workspace migration.

## Repository state

- Application: single Vue 3 + Vite project.
- Editor dependency: `vditor@3.11.2`.
- Modes exposed by the component: WYSIWYG, IR and SV.
- Automated tests: none in the Vrind repository.
- Production build: passing (`vue-tsc -b && vite build`).

## Production output

| Asset | Raw size |
| --- | ---: |
| Application JavaScript | 390,367 bytes |
| Application CSS | 73,416 bytes |

The runtime Vditor assets under `public/dist` are not included in these two figures.

## Known architectural constraints

- `MarkdownEditor.vue` combines Vue bindings, Vditor lifecycle, DOM editing, table UI, observers and page layout behavior.
- Vditor resource paths are tied to `/dist` and global script/style injection.
- Theme setup registers global media-query listeners without component-scoped cleanup.
- There is no stable framework-independent Vrind API.

## Migration guardrails

- Preserve WYSIWYG, IR and SV behavior while establishing the fork.
- Optimize WYSIWYG first, based on measurements rather than rewrite assumptions.
- Keep `vditor@3.11.2` only inside an explicitly marked transitional adapter until the forked modules replace it.
- Do not expose Vditor types through `@nobeta/vrind-core` or `@nobeta/vrind` public APIs.
