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
  assignment: "I’m Rowan. We’ll visit an animal and an object. I’ll stay at the window while you go inside and explore. Come back and tell me the most important thing I should know about each one.",
  message: "What’s the most important thing I should know to understand what this is?",
  preview: item => "I can see the "+(item===Places.meadow?"animal":"object")+" through the glass. I can’t reach it from here. Will you go inside and take a closer look?",
  best: item => "If someone asked you what "+item.plural+" are for, which answer do you think is the best one?"
};


function valleyAsset(path){return window.valleyBundledAssets?.[path]||path;}
