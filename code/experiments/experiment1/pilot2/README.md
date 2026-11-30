# Willow Valley · Teleology Experiment 1, Pilot 2

The adult Prolific pilot opens with the verbatim [Pilot 1 consent form](consent.js). Adults who agree start together in a three-dimensional valley. A trail from the village leads to five habitats. At each stop they watch the animal, judge all four possible purposes independently, then pick the best answer. After the fifth visit, participants may answer the [Pilot 1 demographic questions](demographics.js) about age, gender, race and ethnicity. The participant experience is silent. The [read-aloud and recording script](script.html) contains the exact lines used on screen.

## Adult Pilot 2 in the Study Console

[Willow Valley’s Console registration](https://explanation-lab-studies.web.app/?view=projects&project=TELEOLOGY&study=TELEOLOGY-EXPERIMENT-1-ADULT-ASER&section=setup) targets 30 adults in the single `mixed` launch group. The [hosted study](https://explanation-lab.github.io/teleology/experiment1/pilot2/) and its [registration manifest](explanation-lab.config.json) identify the participant version. Use the Console-generated Sandbox and Prolific links for data collection. Opening the bare hosted URL runs a local session.

## Open the study

Serve this folder with `python3 -m http.server 8000 --bind 127.0.0.1` and open [Willow Valley](http://127.0.0.1:8000/). Choose **Full screen** on the page or **Start exploring** on the welcome screen to enter browser full screen. The scene fills the display edge to edge, with captions and controls overlaid at the bottom. The full-screen button returns if someone exits or reloads mid-visit. On the welcome screen participants can drag across the valley to look around. Each information screen has a single advance button. The four feature movies run for six seconds each before the button is available.

For an on-device session, open the [adult entry](index.html). An optional de-identified `pid` can be supplied in the URL. The default entry is the adult pilot. The lab’s Prolific consent form appears before the welcome. Declining ends the session. The child entry is closed for this pilot.

For the offline single-file ZIP, unpack the archive and open its `index.html`. Option/Alt + Shift + R switches between participant and reviewer views. Opening the file with `?review=1` also goes directly to the reviewer. To build the ZIP, run `python3 author/package_study.py willow-valley.zip` from this directory with Node and FFmpeg installed.

## Review a screen

Open the separate [study reviewer](review.html). Choose an animal to visit its introduction, then choose a screen to jump directly to its journey, observations, questions or four-picture choice. Previous, Replay and Next also work before a movie finishes. The address bar holds a link to the selected screen. Choose **Full screen** in the reviewer header to expand the current screen and collapse the navigation. **Show controls** reopens navigation on the same screen.

The reviewer uses the same screens as the participant experiment, in item-bank order for repeatable inspection. Start of visit opens consent. End of visit includes demographics and the thank-you screen. On a final choice screen, **Cover picture labels** hides the wording while keeping positions fixed.

The ten ecological and human-benefiting observations use the approved [comparison cuts](comparisons/valley), including [Zorp’s clothing clip](comparisons/zorp/H1-after.mp4). Their picture buttons are frames from the same movies. [View Dax’s revised medicine clip](review.html?step=A2.clip.H2) or [Dax’s four picture buttons](review.html?step=A2.best_choice).

| Visit | Ecological observation | Human-benefiting observation |
| --- | --- | --- |
| Zorp | Pollen shakes from the wings as Zorp passes the flowers, which bloom in sequence. | A visitor collects snagged fiber and uses it to sew a sleeve. |
| Dax | Haze drifts toward Dax as it breathes and the air clears over the lake. | A visitor lifts a dry violet flake from the stationary shell and collects it in a medicine jar. |
| Wug | Wind blows seeds from Wug’s coat into hollows where seedlings emerge. | A traveler climbs aboard a passing Wug and gets off farther down the path. |
| Blicket | The water turns blue as Blicket moves through it. | A visitor puts on the harness and attaches the lines to both sides of the cart. |
| Fep | Soil scattered by Fep’s digging covers nearby rabbit droppings, and plants grow there. | A visitor picks up shed pink fibers, holds them over their face and the fibers catch the spores. |

The clips and questions use the normed feature assignments below.

| Animal | Habitat | Behavioral | Ecological | Self-benefiting | Human-benefiting |
| --- | --- | --- | --- | --- | --- |
| Zorp | Willow Meadow | Flying in circles | Helping flowers grow | Having spikes | Helping make clothes |
| Dax | Reedwater Lake | Swimming in circles | Cleaning air | Having a shell | Producing medicine |
| Wug | Pinewood Grove | Buzzing around | Planting seeds | Having thick fur | Helping with travel |
| Blicket | Copper Ridge | Jumping over rocks | Cleaning dirty water | Being poisonous | Pulling carts |
| Fep | Echo Cave | Diving into water | Cleaning up waste | Seeing in darkness | Preventing sickness |

## Procedure and timing

The welcome introduces the five animal kinds and tells participants they will learn about each animal’s features, then say what they think that kind of animal is for. Each new participant receives a random order of the five animals and a separate random order of the four clips for each animal. After all four clips play, their labeled pictures appear on a white screen in the same order, from left to right. The pictures stay in those positions through all five judgments. Reloading the study resumes the saved orders.

For each Yes/No question, a thick blue outline and a blue label identify the current feature in the order the clips played. The question and the two photographed Kids Law thumbs sit directly below the pictures. Participants may endorse any number of features. For the final question, all four cards become selectable. Hovering over a card or focusing it with the keyboard highlights it in place. Participants can tap, click or use the keyboard to choose any feature. The group returns to the village before the next visit. All five visits produce **20 independent endorsements and five best choices**.

## Saving responses

The study restores the schedule and completed trials after a same-tab refresh. An interrupted trial begins again. A new visit after completion gets a fresh session ID and randomized plan.

- **Local sessions** checkpoint each trial in browser storage under `teleology.pilot2.<session_id>`. Completion downloads a 27-row CSV with consent, 20 Yes/No responses, five best choices and one demographics row. Unanswered demographic fields are recorded as `null`, distinct from an explicit “Prefer not to answer” choice. The finish screen also provides a second download.
- **Study Console launches** use the bundled Explanation Lab client when the URL includes `study`. The registered experiment version must match `teleology-exp1-pilot2-willow-valley-v4`. The launcher supplies the participant and condition. The client submits all 67 jsPsych rows and handles the production completion redirect. On a save failure the study retains the run and offers a retry. The offline ZIP uses local CSV export.

The CSV and Console response rows include the following fields. Consent rows include the consent version and agreement. Demographics rows contain `age`, `gender`, `race`, and `ethnicity`.

| Fields | Meaning |
| --- | --- |
| `session_id`, `study_version`, `cohort`, `participant_id` or `condition` | Run and protocol identifiers |
| `animal_order`, `visit_position`, `animal_id`, `animal_name`, `habitat` | Full itinerary and current visit |
| `phase`, `prompt`, `response` | Question type, wording and actual answer (`yes`, `no` or selected feature ID) |
| `feature_id`, `feature_text`, `category`, `norming_item_id` | The queried or chosen property from the [Pilot 1 assignments](stimuli.js) |
| `clip_order`, `clip_position` | Feature IDs in demonstration order and the feature’s 1-based position |
| `card_order_policy` | `clip_order` for the matched layout, or `independent_shuffle` when resuming an earlier run with separately assigned positions |
| `answer_positions`, `option_layout` | Yes/No order and all four final positions with feature IDs, categories, norming IDs, clip positions and left-to-right slots |
| `highlight_position`, `highlight_slot` | Yes/No rows record the 1-based position and horizontal slot of the outlined picture. |
| `response_position`, `response_slot` | Position clicked, and horizontal slot on the final choice |
| `rt`, `rt_from_onset_ms`, `response_available_ms` | Milliseconds from available answers to selection, screen onset to selection, and screen onset to availability. Response timing starts when all four pictures have decoded and the controls for that judgment become available. |
| `study_step`, `stimulus_mode`, `presentation_audio` | Within-session screen number, display method and audio status |

For each participant and animal, sum the Yes responses to measure endorsement breadth (0–4). Identify the prioritized feature or category from the `best_choice` row. Arrays and layouts are encoded as JSON in CSV cells.

## Scenes and future voice recordings

[Materials](materials.js) defines the sites, language, card frame times and card crops. [The item bank](stimuli.js) is a verbatim copy of the original Pilot 1 assignments. [The visit timeline](study.js) uses those two sources for all five animals.

The village, river, bridge, woods, ridge and cave share terrain in [valley.js](valley.js). The additional animals are editable in [Willow Valley animals.blend](author/Willow%20Valley%20animals.blend), and Zorp in [Zorp meadow.blend](author/Zorp%20meadow.blend). Their glTF exports feed the [Zorp animations](author/scene.js) and [other field observations](author/habitats.js), including the [Reedwater Lake](author/reedwater.js), [Pinewood Grove](author/pinewood.js) and [Echo Cave](author/echo-cave.js) animations. Three.js draws the living valley. The player uses standard silent movies, plus recorded journeys when WebGL is unavailable. Landscape and portrait framing use identical action times and poses.

Open the [scene studio](author/studio.html?shot=valley) over HTTP. To inspect a particular observation, use e.g. `?animal=A3&shot=H3`. To rebuild the meshes from the authoring scripts, run Blender 4.5 LTS with `-b --python-exit-code 1 -P author/make_cast.py` or `author/make_meadow.py`. To retain manual Blender edits, export the edited scene to the corresponding GLB with its named pivots.

With Playwright Chromium, Node.js, FFmpeg and the local server available, regenerate the silent media and stills from this folder.

```sh
node author/render_clips.cjs http://127.0.0.1:8000/author/studio.html
node author/render_clips.cjs http://127.0.0.1:8000/author/studio.html --portrait
```

Use `--only=B5` to rebuild just Fep’s dive and its matching still, or `--only=A5,travel-A5` for the entire Echo Cave visit. Set `CHROMIUM_PATH` and `FFMPEG_PATH` to select local binaries. That studio rebuilds the original materials. The approved ecological and human-benefiting movies are rendered with the scripts in `comparisons/valley` and `comparisons/zorp`. Participant playback selects them in every orientation. The `approvedFrames` table in `materials.js` records the 24-fps frame used for each revised picture button. The landscape movies are 1600 × 900 and the portrait movies are 864 × 1152. For the full-screen 4:3 tablet swim, flight, jump and dive, run the same renderer with `--tablet --only=B1,B2,B3,B4,B5` to produce the 1280 × 960 versions. Movies are 24 fps H.264 with no audio track. The local jsPsych, Three.js, glTF loader, Nunito font and thumb artwork follow the Kids Law study. License files for the bundled libraries and font are in [vendor](vendor/).
