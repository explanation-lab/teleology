# Willow Valley · Experiment 2, Pilot 2

An adult discovery study in a 3D valley. The participant and Rowan ride a cable gondola to two sites. Rowan sees the resting target through the cabin window. The participant closes and locks the window, carries the key down the rope ladder, explores alone, then climbs back to reopen the window and hand Rowan one note.

## Open the study

Download and extract the [review package](share/Willow-Valley-Experiment-2-Pilot-2.zip). Open **review.html** to jump around or **index.html** for the participant experience. Keep the extracted files together. The package works offline in a WebGL-capable desktop or tablet browser that supports opening local HTML.

To use the source pages, run the following from this folder and open the [participant study](http://localhost:8000/index.html) or [reviewer](http://localhost:8000/review.html).

~~~sh
python3 -m http.server 8000 --bind 127.0.0.1
~~~

## Procedure

1. Rowan waves and introduces the visit in a white speech bubble, one sentence at a time. Select **Explore** after his last sentence to ride to Willow Meadow and Village Workshop in randomized order. The camera stays in the same cabin seat throughout each ride. The gondola goes directly between the two sites.
2. At each stop, Rowan looks out and points to the animal or object as he explains tapping, rotating and returning. Once he finishes, shut the opaque window cover, lock it and take the key. Use the rope ladder to reach the ground. The window and key highlight in the shared cabin view. After Rowan explains the hatch, the camera pans down to its latch. The highlighted hardware accepts clicks, taps and keyboard activation. A key indicator appears at the hatch, on the ladder and when the participant returns to unlock the window.
3. Explore by clicking or tapping different parts of the target. Each site offers seven hidden regions with the same selectable screen area. They follow the visible silhouette as participants rotate the target, and actions play from the chosen side. Switch parts at any time and drag sideways to look around. Keyboard users can rotate with the arrow keys on the focused scene and Tab to a part to activate it with Enter or Space. Participants can leave after any number of discoveries, including zero. Select **Return** to climb back up, unlock the window and open it to give Rowan the original resting view. A spotlight identifies the target while Rowan asks his question. Write and hand over one note about what matters most for understanding the target. Both notes precede the purpose questions.
4. Choose one best purpose per target from seven picture cards, in visit order. Card positions are independently shuffled and saved per target.

Select **Show click regions** in the reviewer to inspect the seven active areas as you turn either target.

The [reviewer guide](guide.html) describes the 14 actions. The reviewer has direct links to all screens, including each action, both viewing windows, both message prompts, the note handoffs and both follow-ups. For example, use [Zorp’s inside](review.html?step=meadow.action.inside), [the reed device’s effect](review.html?step=workshop.action.purpose), or [Zorp’s message](review.html?step=meadow.message). The participant entry point has no reviewer controls. The two sites, 3D models, action animations and candidate wording come from Experiment 2 Pilot 1.

## Local data

At the end of the participant route, **Save responses** exports the session JSON. This review build keeps data in the participant’s tab and does not upload responses. Reloading the tab restores its assigned order, current screen and message draft. Start in a fresh browser session for a new run. The reviewer does not read or write participant storage.

- **messages** stores the verbatim message, item, visit, prompt, recipient, fixed viewing condition, and foreground response time in milliseconds. Each row also contains the ordered actions initiated and outcomes presented before the message, all available features, a flag for presentation of both the internal and functional outcomes, and exploration time.
- **choices** stores the later best-purpose response, feature, label, item, visit, complete card order, one-based position and response time. Card position is counted in reading order when a tablet wraps the cards.
- **events** distinguishes action initiation, first identifiable consequence rendered, completion and interruption. Action IDs link events across attempts. Logs also identify view rotations, touches with no effect, tab visibility changes during exploration, and visit entry and exit. An interruption records its cause, including the newly selected feature when someone switches parts. Each completed briefing is logged. Each action start includes the viewing angle and selectable area in CSS pixels squared. The window and key operations record input source, time on the screen and time since the control became available. Ladder departures and arrivals, note handoffs and receipts have separate events. Presentation is an opportunity to observe the rendered consequence, not a measure of attention.
- **active_ms** accumulates foreground screen time across ordinary refreshes, excluding time the page is hidden. Browsers that block tab storage still allow the final download during an uninterrupted session.

The primary measure is what participants spontaneously choose to communicate. Code the verbatim text independently of the later purpose choice. Compare messages with the record of which outcomes were available and which were presented.

Rebuild the offline package after source or picture edits with
~~~sh
python3 package.py
~~~
