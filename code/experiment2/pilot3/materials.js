// The original landscape uses these coordinates to lay out its terrain and trails.
const PilotMaterials = { habitats: {
  A1: {name: "Willow Meadow", x: -8, z: -12}, A2: {name: "Reedwater Lake", x: 18, z: 3},
  A3: {name: "Pinewood Grove", x: -22, z: -6}, A4: {name: "Copper Ridge", x: -17, z: -24},
  A5: {name: "Echo Cave", x: 16, z: -17}
} };

const Paths = {
  inside: {label:"Look inside",features:["chambers","fan"]},
  activity: {label:"See what it does",features:["behavior","purpose"]}
};
const Places = {
  meadow: {place:"Willow Meadow",name:"Zorp",plural:"Zorps",parts:{
    chambers:["Chambers","Having a bead that moves through chambers inside"],
    fan:["Fan","Having a fan that opens and closes inside"],
    behavior:["Flight","Flying in circles"],purpose:["Flowers","Helping flowers grow"]
  }}
};
const VisitWords = {
  assignment:["I’m Rowan, and I’d like you to meet Zorp.",
    "When you come back, tell me the most important thing I should know to understand what Zorp is."],
  preview:["Down there, you can turn Zorp and choose what you’d like to explore.",
    "Shut the window so I can’t watch while you explore."],
  message:"What’s the most important thing I should know to understand what this is?",
  best:item=>"If someone asked you what "+item.plural+" are for, which answer do you think is the best one?"
};
const LiftControls = {
  preview:{label:"Shut the window",event:"window_shut"},
  open_window:{line:"Open the window so I can see Zorp.",label:"Open the window",event:"window_opened"}
};
function valleyAsset(path){return path;}
