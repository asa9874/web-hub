# Gameplay prototype v0.1

Historical architecture checkpoint. The current asset manifest, sprite adapter and visual QA are documented in [VISUAL-ASSETS-v1.md](VISUAL-ASSETS-v1.md). Combat modules remain unchanged.

Skill source: https://github.com/openai/plugins/tree/main/plugins/game-studio

Installed 2026-10-29 into `~/.codex/skills`: game-studio, web-game-foundations, phaser-2d-game, game-ui-frontend, game-playtest. Read and applied their SKILL.md files. Shared Phaser architecture, frontend prompts and playtest checklist were read from the same upstream repository because the skill installer copies skill directories without plugin-level references. No art skills or generated assets.

## Agreed boundaries before combat implementation

- Fantasy / verbs: read gaps, move, double jump, dash through danger, hold fire, time a special-shot parry.
- Loop: one arena → five telegraphed attacks → phase 2 at half health → victory or defeat → immediate retry. Target sustained-fire battle: about one minute.
- Fixed 1280×720 coordinates, full-arena camera, Phaser FIT scaling.
- `core/`: framework-free simulation at 120Hz; timers use simulation seconds. Pausing freezes all combat timers. No save system for this prototype.
- `input.ts`: physical key mapping, held actions and one-shot action edges.
- `core/patterns.ts`: authored pattern registry, durations, speeds, phase scaling and callbacks.
- `core/bullets.ts`: reusable bullet pool, bounded homing and swept collision.
- `render.ts`: disposable Phaser Graphics; geometry only. Replace this layer with asset-backed views later without changing rules.
- `ui.ts`: DOM HUD, modal, accessible buttons and development tools; one combat HUD along the upper edge, no permanent central panel.
- `scene.ts`: input → simulation → renderer/HUD bridge. No combat rules.
- No asset manifest required while there are zero external assets. Future assets belong to characters/environment/ui/fx/audio domains, referenced by manifest keys.
- Debug: F3, deterministic seed, pattern lock, invulnerability, healing, boss reset, 300-bullet benchmark. Test API only in development or explicit `?test=1` preview.
- UI direction: dark slate arena; cyan player, low-opacity blue shots, coral enemy rounds, gold diamond parry rounds, violet boss. Motion reserved for tells, hit, jump, dash and parry. Monospace labels, compact DOM HUD, secondary tools hidden initially.
- QA: meaningful simulation tests per milestone, production build, actual Chromium key input, screenshots of combat/modal/phase/parry, resize, sustained-fire victory and real-time 300-bullet frame sampling.
