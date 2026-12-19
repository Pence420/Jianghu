# Jianghu Obscura combat assets

## Battle sprites

Training and expeditions use the same twelve animated 2D fighters on the layered ink stage. The battle renderer creates a transparent canvas texture per actor and does not request character GLBs.

![Lin Feng and the eleven opponent sprites](art/sprite-roster.png)

- `src/game/spriteArt.ts` draws the costume, hands, weapons and hair as layered vector paths. One hundred drawing units equal one world unit before character scaling.
- `src/game/spriteMotion.ts` defines the roster, stances and attack poses. `strikeBeats` feeds both the poses and the effects. The final beat determines damage timing.
- `src/game/actors.ts` connects the action clock to each sheet, mirrors opponents and updates both weapon markers for the trail. Keep the transparent margins out of the target area in `sceneEngine.ts`.
- Use **Training → Inspect** to zoom in on Lin Feng or switch opponents. **Arena** changes the biome and attack pattern. The radial menu opens **Weapons**, **Skills** and **Guard** without editing a saved run.

## Technique cards and timing

- `src/components/ScrollArt.tsx` uses the same sprite painter to illustrate each technique. The training library, the active hand and the post-combat draft share those illustrations.
- Normal and elite fights offer up to three unlearned techniques before the regular loot choice. Pick with the mouse or number keys. When all four slots are filled, replace a slot or keep the new scroll in the collection. Learning a scroll saves the updated loadout immediately. The final boss still ends the run.
- Basic attacks and Flowing Water resolve immediately. Offensive techniques use the shared beat meter in both modes. The timing profile in `src/game/skillTiming.ts` gives 900, 760 and 640 ms per beat at 1×, 1.5× and 2×. Perfect timing covers 62–80% of the beat. Missing a beat still plays the attack.
- Enemy follow-up poses use the hit index from the defense clock. Adjusting attack silhouettes in `spriteMotion.ts` leaves parry and dodge windows unchanged.

## Archived 3D models

These are independent of the battle sprites. Run `bash art/build.sh 0 1 2 3 4 5 6 7 8 9 10 11` from the repository with Blender 5.3 on PATH. Pass individual indices for partial builds. This replaces the corresponding packed editable scenes in `art/roster` (ignored) and the lighter GLBs in `public/assets/models`. Save manual changes separately. Blender imports each export again to check readability.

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

## GLB compatibility checks

Keep the right-hand socket named `WeaponMount_R`, the torso named `Chest`, and the player's removable blade named `Sword`. The clip list in `src/game/assetPipeline.ts` is shared by the loader and tests.

- Loops include combat_idle, forward_dash, stagger and victory.
- Strikes include basic_sword_attack, heavy_sword_attack, martial_arts_casting and counterattack.
- Reactions include dodge, parry, hit_reaction and death.

Run `npm run verify` for asset, timing, effect and equipment checks, `npm run lint` for TypeScript, and `npm run build` for the production build.
