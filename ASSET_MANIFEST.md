# Jianghu Obscura combat assets

The game loads self-contained GLBs from `public/assets/models` on demand. A procedural rig covers loading and failed downloads. The scene caches templates and clones skeletons per actor. Each actor has an independent mixer and hit flash. The scene drives combat movement and the rig drives local motion.

## Blender source

Run `bash art/build.sh 0 1 2 3 4 5 6 7 8 9 10 11` from the repository with Blender 5.3 on PATH. Pass individual indices for partial builds. This replaces the corresponding packed editable scenes in `art/roster` (ignored) and the lighter runtime GLBs. Save manual changes separately. Blender imports each export again to check readability.

| Index | File stem | Equipment |
| --- | --- | --- |
| 0 | lin_feng_swordsman | Jian, with runtime dao and qiang variants |
| 1 | bandit_swordsman | Curved saber |
| 2 | spear_disciple | Tasselled spear |
| 3 | poison_assassin | Paired venom daggers |
| 4 | demonic_cultivator | Crimson blade |
| 5 | fallen_martial_master | Heavy sword |
| 6 | nameless_sword_saint | Golden Qi sword |
| 7 | iron_monk | Ring staff |
| 8 | shadow_archer | Crossbow |
| 9 | blood_blade_general | War saber |
| 10 | jade_puppet_master | Jade focus |
| 11 | crimson_empress | Paired fans |

The models share a skeleton layout and motion library. The last five use earlier body and portrait bases with alternate equipment. Reference textures use projected UVs with overlap. Fine detail is baked into color, with material roughness and metalness values. Hair and robes use animated bones.

## Runtime contract

Keep the right-hand socket named `WeaponMount_R`, the torso named `Chest`, and the player's removable blade named `Sword`. The clip list in `src/game/assetPipeline.ts` is shared by the loader and tests.

- Loops include combat_idle, forward_dash, stagger and victory.
- Strikes include basic_sword_attack, heavy_sword_attack, martial_arts_casting and counterattack.
- Reactions include dodge, parry, hit_reaction and death.

Run `npm run verify` for asset, timing, effect and equipment checks, `npm run lint` for TypeScript, and `npm run build` for the production build. Use Training → Build to switch weapons, techniques, biomes and opponents without changing a saved run.
