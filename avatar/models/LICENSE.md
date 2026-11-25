# Ellen Lab avatar — model license

**Active file:** `ellen-vibe.vrm`

## What this is

An **original Lab presentation** of a feminine VTuber-style avatar for the Ellen
QA assistant UI. Visual direction (vague tone only): dark hair, cool / sleepy
energy, muted streetwear palette.

## What this is NOT

- **Not** Ellen Joe, **not** Zenless Zone Zero, **not** HoYoverse / miHoYo IP.
- No shark motifs, no ZZZ outfit replicas, no teal–cyan “mascot” markings meant
  to evoke that character, no name or likeness rip.
- Any resemblance to commercial characters is coincidental and unintentional.

## Base mesh provenance (CC0)

The underlying VRM mesh/textures are derived from the **β VRoid Studio sample**
line redistributed as **Sendagaya Shino** (千駄ヶ谷 篠):

| Field | Value |
| --- | --- |
| Licence | **CC0 1.0** |
| Upstream FAQ | https://vroid.pixiv.help/hc/en-us/articles/4402614652569 |
| CC0 deed | https://creativecommons.org/publicdomain/zero/1.0/ |
| Mirror used | [madjin/vrm-samples](https://github.com/madjin/vrm-samples) `vroid/beta/Sendagaya_Shino.vrm` |

CC0 waives copyright; courtesy attribution to pixiv Inc. / VRoid Project β samples
and the madjin mirror.

## Lab restyle (original presentation)

Runtime material tinting in `../vrm-avatar.js` (`applyEllenVibeRestyle`):

- Hair pushed toward near-black charcoal
- School teal accents neutralized toward muted graphite / dusty plum
- Tops / bottoms / shoes toward cool streetwear neutrals
- Soft “relaxed” idle expression for sleepy/cool energy

That restyle is original Lab work for Ellen’s **assistant** front-end. It does
not claim or imply any ZZZ affiliation.

## Viewer stack

three.js + `@pixiv/three-vrm` (CDN). Separate from the model licence.
