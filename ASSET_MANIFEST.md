# Jianghu Obscura — External 3D Asset Manifest

This document specifies all externally authored rigged `.glb` character assets, skeleton bones, weapon mounts, textures, scales, and animation clips expected by `src/game/assetPipeline.ts`.

> **Note:** External `.glb` model files are **not** bundled or fabricated inside this repository. Until you drop the `.glb` files below into `/public/assets/models/`, the runtime uses the articulated procedural fallback rigs in `src/game/models.ts`.

---

## Global Technical Standards

- **Format:** glTF 2.0 Binary (`.glb`), Draco/meshopt optional.
- **Coordinate System:** Y-up, facing `+Z` in bind pose, feet resting flush on `y = 0`.
- **Target Budget (MacBook Air M4 16GB @ 60 FPS):**
  - Normal enemies: `8k – 18k` triangles each.
  - Player & Elite: `15k – 28k` triangles.
  - Boss (`nameless_sword_saint`): `20k – 35k` triangles.
- **Textures:** Embedded PBR maps (`baseColor`, `normal`, `roughnessMetallic`, optional `emissive`), `1024×1024` or `2048×2048`, painterly ink-wash aesthetic (matte fabrics, low specular plastic sheen).
- **Weapon Bone Names (checked in order):**
  - Right hand: `mixamorigRightHand`, `RightHand`, `Hand_R`, `WeaponMount_R`
  - Left hand (dual-wield): `mixamorigLeftHand`, `LeftHand`, `Hand_L`, `WeaponMount_L`

---

## Required Animation Clips (All 7 Characters)

Every `.glb` should export the following 12 named animation clips (case-sensitive):

1. `combat_idle` (looping)
2. `forward_dash` (looping)
3. `basic_sword_attack` (one-shot)
4. `heavy_sword_attack` (one-shot)
5. `martial_arts_casting` (one-shot)
6. `dodge` (one-shot)
7. `parry` (one-shot)
8. `counterattack` (one-shot)
9. `hit_reaction` (one-shot)
10. `stagger` (looping)
11. `death` (one-shot, clamped on last frame)
12. `victory` (looping)

---

## Character Asset Table

| Character ID | Expected File Path | Scale | Weapon Mount & Prop | Required Texture Maps | Visual Reference |
| --- | --- | --- | --- | --- | --- |
| `player` (Lin Feng) | `/public/assets/models/lin_feng_swordsman.glb` | `1.00` | Right hand — Wandering Jian | `baseColor`, `normal`, `roughnessMetallic` | `/public/assets/aistudio/image_b62f68bf.png` |
| `bandit_swordsman` | `/public/assets/models/bandit_swordsman.glb` | `1.00` | Right hand — Iron Saber (Dao) | `baseColor`, `normal`, `roughnessMetallic` | `/public/assets/aistudio/image_09ac03d9.png` |
| `spear_disciple` | `/public/assets/models/spear_disciple.glb` | `1.04` | Right hand — Ash-Wood Sect Spear | `baseColor`, `normal`, `roughnessMetallic` | `/public/assets/aistudio/image_1c88be2c.png` |
| `poison_assassin` | `/public/assets/models/poison_assassin.glb` | `0.96` | Right + Left hand — Twin Jade-Venom Curved Daggers | `baseColor`, `normal`, `roughnessMetallic`, `emissive` (venom edge) | `/public/assets/aistudio/image_5d97fab8.png` |
| `demonic_cultivator` | `/public/assets/models/demonic_cultivator.glb` | `1.06` | Right hand — Corrupted Qi Orb / Staff | `baseColor`, `normal`, `roughnessMetallic`, `emissive` (qi seals) | `/public/assets/aistudio/image_997fe8d5.png` |
| `fallen_martial_master` | `/public/assets/models/fallen_martial_master.glb` | `1.12` | Right hand — Heavy Iron Greatsword | `baseColor`, `normal`, `roughnessMetallic`, `emissive` (talisman) | `/public/assets/aistudio/image_93c135de.png` |
| `nameless_sword_saint` | `/public/assets/models/nameless_sword_saint.glb` | `1.16` | Right hand — Ancestral Silver-Gold Jian | `baseColor`, `normal`, `roughnessMetallic`, `emissive` (sword intent) | `/public/assets/aistudio/image_e45adf24.png` |

---

## Integration Notes

- `characterAssetCache.loadGlbTemplate(url)` caches parsed `GLTF` scenes and clips.
- `characterAssetCache.instantiateCached(url)` clones skeletons safely with `SkeletonUtils.clone`.
- `characterAssetCache.attachWeaponToBone(root, weaponObj, spec.weaponBoneNames)` binds separate weapon meshes to the target hand bone.
- Combat hit frames and slash/Qi VFX are synchronized from `sceneEngine.ts` using normalized clip durations.
