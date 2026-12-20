# Assets received from the owner

## Built in on 20 Dec 2026
| File | Where it ended up |
|---|---|
| `forest_ground_04`, `dirt_floor`, `rocks_ground_02`, `sand_03` | terrain, grass and beaches (ground.js layers 0-3) |
| `Snow015_4K-JPG` | snow line on the peaks (layer 4) |
| `square_concrete_pavers` | pavements (layer 5) |
| `Facade021A`, `Facade025B` | tower and block walls, one picked per building (layers 6-7) |
| Megascans `industrial plank bar wood` | wood (layer 8) |
| `Fabric087` | sofa and seat cloth (layer 9) |
| `german_town_street_8k` | day sky photo |
| `venice_sunset_8k` | evening sky photo |
| `NightEnvironmentHDRI011_2K` | night sky photo |
| `IndoorEnvironmentHDRI020_4K` | indoor probe (reflections inside buildings) |
| `Road011A_4K-PNG` | kept for the roads pass - roads already use ambientCG Road001 |
| `kenney_car-kit` | 20 vehicles in traffic, the garage and parked around the map; cones and crash debris on the roads |
| `kenney_furniture-kit` | 140 models furnishing all 14 interior types (3d/furn3d.js) |

## Still waiting on
Mixamo, same 65-bone rig, FBX Binary / With Skin / 30 fps:
- 2 to 4 clothed characters with faces (man, woman, police, soldier) - X Bot is a blank grey mannequin
- animations IDLE, WALKING, RIFLE AIMING IDLE, FIRING RIFLE, STANDING DEATH BACKWARD

ambientCG, 2K-JPG: Facade (2-3 more), Bricks, Grass, Metal Plates, Roof, Wood Siding.

## Received but not usable yet
| File | Why |
|---|---|
| `78e99eb8-X_Bot.fbx` + Jogging / Jump_Down / Shoved_Reaction / Start_Plank | Mixamo 65-bone rig; the game's characters use the Quaternius Universal skeleton, so these need a retarget pass. Start_Plank would suit army-base press-ups once the rig lands. |
| `298488f4-Draw_Sword_1.fbx`, `3ddcf977-Texting_While_Standing.fbx` | not needed in this game |
| `6841f656-character.fbx` | 67 bones, zero geometry - exported Without Skin |

## Rejected
- `free_1975_porsche_911_930_turbo.glb` - real Porsche brand and design, Play Store risk.
- `scifi_girl_v_01.glb`, `vikingmedieval_game_character.glb`, `20_npc_characters_pack` - no skeleton.
- `kloofendal_..._puresky_8k.exr`, `relax_inn_..._8k.exr`, `docklands_02_8k.exr` - PIZ EXRs no reader here decodes. 2K HDR instead.
- `Terrain005` (zip, exr, 1K.obj) - baked for one specific mountain mesh, not tileable.
- `map_59_-_65.glb`, `velma.glb`, `jason_duval_stylized_3d.glb` - ripped from other games / protected characters.

## Already in the game from earlier batches
Downtown City MegaKit, Medieval Village MegaKit, Universal Base Characters, KinemIQ animations,
Kenney City Kit (Commercial), Kenney Road Block Kit, Kenney RPG Audio, RetroFleshed gun arsenal,
Shuriken military + winter kits, jungle set, duck pond, helicopters, APC, submarine, F-16,
RgsDev low-poly vehicle pack, the owner's own cars (saloon, coupe, estate, Vortex GT), farm animals,
ambientCG Road001, the owner's car-engine recording.
