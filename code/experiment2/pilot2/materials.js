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
    parts: {
      behavior: ["Ear", "Flying in circles"], protection: ["Spines", "Having spikes"],
      purpose: ["Wing", "Helping flowers grow"], color: ["Flank", "Changing color"],
      size: ["Paw", "Growing larger"], shape: ["Tail", "Changing shape"],
      inside: ["Belly", "Having moving air sacs inside"]
    }
  },
  workshop: {
    place: "Village Workshop", name: "Reed device", plural: "these devices",
    parts: {
      behavior: ["Ring", "Spinning a ring"], band_color: ["Lower band", "Turning the lower band blue"],
      purpose: ["Tray lip", "Making cord for people"], color: ["Side panel", "Turning the casing purple"],
      size: ["Foot", "Growing larger"], shape: ["End panel", "Changing shape"],
      inside: ["Lid", "Having rollers inside"]
    }
  }
};


const VisitWords = {
  welcome: "Welcome to Willow Valley",
  assignment: "I’m Rowan. We’ll visit an animal and an object. We’ll ride together in this gondola. I’ll wait here while you climb down and explore. Come back and tell me the most important thing I should know about each one.",
  message: "What’s the most important thing I should know to understand what this is?",
  preview: item => "I can see the "+(item===Places.meadow?"animal":"object")+" through the glass. Shut the window before you climb down, so I won’t see what happens while you explore.",
  best: item => "If someone asked you what "+item.plural+" are for, which answer do you think is the best one?"
};

const LiftControls = {
  preview: {label:"Shut the window",event:"window_shut"},
  lock: {line:"Turn the key to lock the window.",label:"Lock the window",event:"window_locked"},
  take_key: {line:"Take the brass key with you. You’ll need it when you come back.",label:"Take the key",event:"key_taken"},
  ladder: {line:"The rope ladder is under the hatch. I’ll wait here.",label:"Climb down the rope ladder",event:"descent_started"},
  unlock: {line:"Welcome back! Use your key to unlock the window.",label:"Unlock the window",event:"window_unlocked"},
  open_window: {line:"Open the window so I can see again.",label:"Open the window",event:"window_opened"}
};


function valleyAsset(path){return window.valleyBundledAssets?.[path]||path;}
