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
  assignment: "You’ll explore an unfamiliar animal and an unfamiliar object. Imagine another visitor will come after you. They’ll see a picture of each one, but they won’t be able to explore it. After each visit, you’ll leave them one message.",
  message: "What’s the most important thing for the next visitor to know to understand what this is?",
  best: item => "If someone asked you what "+item.plural+" are for, which answer do you think is the best one?"
};
const PracticeParts = {lid:["Lid"], switch:["Round button"]};

function valleyAsset(path){return window.valleyBundledAssets?.[path]||path;}
