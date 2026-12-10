# Willow Valley · Experiment 2, Pilot 2

A two-visit adult discovery study. Rowan, a visitor in the 3D valley, sees each resting target through a glass viewing window. The participant steps inside, explores, returns to the window and hands Rowan one note about what matters most for understanding that target.

## Open the study

Download and extract the [review package](share/Willow-Valley-Experiment-2-Pilot-2.zip). Open **review.html** to jump around or **index.html** for the participant experience. Keep the extracted files together. The package works offline in a WebGL-capable desktop or tablet browser that supports opening local HTML.

To use the source pages, run the following from this folder and open the [participant study](http://localhost:8000/index.html) or [reviewer](http://localhost:8000/review.html).

~~~sh
python3 -m http.server 8000 --bind 127.0.0.1
~~~

## Procedure

1. Meet Rowan at the trailhead, then visit Willow Meadow and Village Workshop in randomized order.
2. See the resting target from Rowan’s side of the glass. The shutter closes when the participant steps inside. At the site, click or tap any part to try it, including while a different action is still playing. Drag sideways to look around. With a keyboard, use the arrow keys on the focused scene or Tab to a part and press Enter or Space. Participants can return to Rowan with any number of discoveries.
3. At the window, Rowan sees the same resting target and asks what matters most for understanding it. The participant writes a note and hands it to Rowan. The handoff is animated and the note contains the participant’s own words. Both messages precede any mention of purpose or presentation of candidate answers.
4. Choose one best purpose per target from seven picture cards, in visit order. Card positions are independently shuffled and saved per target.

The [reviewer guide](guide.html) describes the 14 actions. The reviewer has direct links to all screens, including each action, both viewing windows, both message prompts, the note handoffs and both follow-ups. For example, use [Zorp’s inside](review.html?step=meadow.action.inside), [the reed device’s effect](review.html?step=workshop.action.purpose), or [Zorp’s message](review.html?step=meadow.message). The participant entry point has no reviewer controls. The two sites, 3D models, action animations and candidate wording come from Experiment 2 Pilot 1.

## Local data

At the end of the participant route, **Save responses** exports the session JSON. This review build keeps data in the participant’s tab and does not upload responses. Reloading the tab restores its assigned order, current screen and message draft. Start in a fresh browser session for a new run. The reviewer does not read or write participant storage.

- **messages** stores the verbatim message, item, visit, prompt, recipient, fixed viewing condition, and foreground response time in milliseconds. Each row also contains the ordered actions initiated and outcomes presented before the message, all available features, a flag for presentation of both the internal and functional outcomes, and exploration time.
- **choices** stores the later best-purpose response, feature, label, item, visit, complete card order, one-based position and response time. Card position is counted in reading order when a tablet wraps the cards.
- **events** distinguishes action initiation, first identifiable consequence rendered, completion and interruption. Action IDs link events across attempts. Logs also identify view rotations, touches with no effect, tab visibility changes during exploration, and visit entry and exit. An interruption records its cause, including the newly selected feature when someone switches parts. Window visits, handoffs and receipts have separate events. Presentation is an opportunity to observe the rendered consequence, not a measure of attention.
- **active_ms** accumulates foreground screen time across ordinary refreshes, excluding time the page is hidden. Browsers that block tab storage still allow the final download during an uninterrupted session.

The primary measure is what participants spontaneously choose to communicate. Code the verbatim text independently of the later purpose choice. Compare messages with the record of which outcomes were available and which were presented.

Rebuild the offline package after source or picture edits with
~~~sh
python3 package.py
~~~
