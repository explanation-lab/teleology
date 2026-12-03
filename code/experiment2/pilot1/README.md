# Willow Valley · Experiment 2, adult pilot 1

An interactive, local 3D norming study. From this directory, run `python3 -m http.server 8000 --bind 127.0.0.1` and open the [participant study](http://127.0.0.1:8000/) or the [reviewer](http://127.0.0.1:8000/review.html). The study requires a WebGL-capable browser and loads its own bundled assets.

## Visit

Start exploring opens the journey from the animated, draggable Willow Valley panorama. Each participant visits Willow Meadow and Village Workshop once, in random order. Touch a part directly or select its white-ringed dot. Keyboard users can focus a dot and press Enter or Space. Both sites invite participants to explore as much as they like. **Finish exploring** appears after any one 6.2-second interaction completes. Participants can then leave or continue trying and repeating interactions. After the first stop, the camera returns to the village, pans across the valley and follows the trail to the other site. After the second stop, it returns to the valley before the questions begin. Reduced-motion mode shortens the camera transitions.

| Zorp | Reed device | What happens |
| --- | --- | --- |
| Ear | Ring | Zorp circles a rock or the ring spins |
| Spines | Lower band | Zorp turns to show its spikes or the device’s brown band turns blue |
| Wing | Tray lip | Falling pollen opens flowers or reeds become cord used by a villager |
| Flank | Side panel | The coat changes color or the green casing turns purple |
| Paw | Foot | The whole entity grows beside a fixed landmark |
| Tail | End panel | Zorp's waist or the device's housing narrows in the middle |
| Belly | Lid | A cutaway reveals air sacs or the lid opens to reveal rollers |

After **both** visits, participants judge each entity in visit order. All seven labeled picture cards stay in fixed positions. Each candidate is highlighted in turn for an independent thumbs-up or thumbs-down response. The final question asks for one best picture from the same arrangement. Cards follow the order in which the participant first activated each feature, followed by untried features in a randomized order fixed for that session. On narrower displays the cards wrap in the same order. Pictures are stills from the actual interactions. The thumb images, caption, card treatment, question wording and reviewer styling come from Experiment 1 Pilot 2.

## Reviewer

Choose a site and screen in the reviewer panel to inspect the welcome, camera journeys, interactive stops, each individual action, each judgment, and the ending. Previous, Replay, Next, Full screen and Hide controls operate independently of the participant progression rule. **Cover picture labels** is available on best-choice screens. The current screen has its own shareable URL, such as [Zorp’s shape change](http://127.0.0.1:8000/review.html?step=meadow.action.shape). The reviewer uses a fixed order and keeps participant sessions separate.

## Data

**Save answers** downloads a JSON file with the session ID, version, assigned visit order, card orders, 14 independent endorsements, two best choices, response times and the event log. The local pilot uses tab-local storage. Reloading restores the assigned order and current screen. An interrupted interaction is logged and its station reopens.

Event rows distinguish `visit_enter`, `visit_exit`, `action_start`, `outcome_presented`, `action_complete`, `action_interrupted`, and `answer`. An action ID links events from each activation. Attempts and first/repeat status are recorded per feature. An outcome presentation marks the first rendered identifiable consequence. Static features such as spikes can also be visible on entry. An endorsement records the participant’s judgment regardless of whether they activated the corresponding outcome. Backgrounding a tab pauses the animation. Earlier pilot sessions have a separate storage key.

The original landscape, Zorp model and display reference are in the [Willow Valley Pilot 2 source](../../experiments/experiment1/pilot2/).
