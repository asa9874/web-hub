# PixelFX vendored source

- Upstream: https://github.com/patch-gg/pixelfx
- Pinned upstream commit: `a84159688af3ca37a4be05a0d422b94451b2e24e`
- License: `pixelfx/LICENSE` and `pixelfx/NOTICE.md`.
- This is an ordinary source directory, not a Git submodule. A clone needs no submodule initialization.
- Project additions: `src/fx/game/astral-mage.js` and `src/fx/game/elemental-missile.js`, which reference this game's authored Painter sources.
- Generated previews, nested checkout metadata and the separately licensed `gallery/fonts` are excluded.

The game and asset builders use `pixelfx/src` and `pixelfx/tools`. Existing actor and projectile sheets ship under `public/assets/pixel`; regeneration requires only Node and the installed development dependencies.
