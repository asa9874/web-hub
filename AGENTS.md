# Graphics replacement: PixelFX

- The user instruction on 2026-11-02 supersedes the previous P16-only restriction: discard the active illustrated graphics and rebuild the whole presentation with patch-gg/pixelfx.
- Apply `vendor/pixelfx/skills/pixelfx/SKILL.md` (or the local `.agents/skills/pixelfx/SKILL.md` installation): render, inspect, refine. Retain source, MIT license and notices. Do not ship the separately licensed Patch Pixel font.
- The subsequent user instruction explicitly supersedes the gameplay preservation rule for boss attacks: replace all boss patterns, hit geometry and attack effects using PixelFX. Preserve player movement, input, HP, dash and contact-based parry rules. Both battle and laboratory use the same new spell definitions and collision code. Presentation never creates hits.
- Use a coherent pixel grid and palette across actors, projectiles, arena, hazards and DOM HUD. No legacy illustration, P16 shader or soft illustration background in the active build.
- Bake effect sheets with checked-in PixelFX tools for bounded cost. Nearest-neighbour textures, stable anchors, fixed instance caps.
- Retire old artwork, code and visual-specific tests to `archive/graphics-v1` outside the active build. Historical artifacts can remain as history.
- Verify 18 patterns, real input, parry success/failure, cancel/restart, Canvas/reduced settings, resize, production subpath and 300-bullet performance.
