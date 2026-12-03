// The original landscape uses these coordinates to lay out its terrain and trails.
const PilotMaterials = { habitats: {
  A1: {name: "Willow Meadow", x: -8, z: -12}, A2: {name: "Reedwater Lake", x: 18, z: 3},
  A3: {name: "Pinewood Grove", x: -22, z: -6}, A4: {name: "Copper Ridge", x: -17, z: -24},
  A5: {name: "Echo Cave", x: 16, z: -17}
} };

// During exploration, only the touched part is named. The candidate wording is used after both visits.
const Places = {
  meadow: {
    place: "Willow Meadow", name: "Zorp", plural: "Zorps",
    hint: "Touch the dots on the Zorp to see what happens.",
    parts: {
      behavior: ["Ear", "Flying in circles"], protection: ["Spines", "Having spikes"],
      purpose: ["Wing", "Helping flowers grow"], color: ["Flank", "Changing color"],
      size: ["Paw", "Growing larger"], shape: ["Tail", "Changing shape"],
      inside: ["Belly", "Having moving air sacs inside"]
    }
  },
  workshop: {
    place: "Village Workshop", name: "Reed device", plural: "these devices",
    hint: "Touch the dots on the device to see what happens.",
    parts: {
      behavior: ["Ring", "Spinning a ring"], band_color: ["Lower band", "Turning the lower band blue"],
      purpose: ["Tray lip", "Making cord for people"], color: ["Side panel", "Turning the casing purple"],
      size: ["Foot", "Growing larger"], shape: ["End panel", "Changing shape"],
      inside: ["Lid", "Having rollers inside"]
    }
  }
};

// Used by both the participant screens and the reviewer's recording script.
const VisitWords = {
  welcome: "Welcome to Willow Valley! You’ll visit two places. At each stop, touch a part to see what happens. Then keep exploring or move on when you’re ready.",
  travel: item => "Let’s follow the path to "+item.place+".",
  finish: "Finish exploring",
  explore: item => item.hint+" Explore as much as you like.\nWhen you’re finished, select Finish exploring.",
  back: "Let’s head back to Willow Valley.",
  hub: item => "Back in Willow Valley. Let’s visit "+item.place+" next.",
  instructions: item => "Now that you know about "+item.plural+", we want to see what you think "+item.plural+" are for. Tap thumbs-up to say yes or thumbs-down to say no.",
  question: (item,id) => "Do you think "+item.plural+" are for "+item.parts[id][1].toLowerCase()+"?",
  best: item => "If someone asked you what "+item.plural+" are for, which answer do you think is the best one?",
  choose: "Tap one picture.",
  end: "Thank you for visiting Willow Valley!"
};
