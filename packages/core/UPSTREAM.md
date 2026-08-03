# Upstream baseline

Vrind Core is being migrated from Vditor 3.11.2 under the MIT License.

- Upstream: https://github.com/Vanessa219/vditor
- Initial compatibility baseline: npm `vditor@3.11.2`
- Local reference checkout at migration time: `D:\Education\Git\vditor`

The adapter in `src/legacy-vditor-adapter.ts` is transitional. It exists so the workspace can remain runnable while editor modules are imported, tested and rewritten. Public Vrind APIs must not expose Vditor implementation types.
