// The original landscape uses these coordinates to lay out its terrain and trails.
const PilotMaterials = { habitats: {
  A1: {name: "Willow Meadow", x: -8, z: -12}, A2: {name: "Reedwater Lake", x: 18, z: 3},
  A3: {name: "Pinewood Grove", x: -22, z: -6}, A4: {name: "Copper Ridge", x: -17, z: -24},
  A5: {name: "Echo Cave", x: 16, z: -17}
} };

const Paths = {
  inside:{label:"View its insides",options:["Look at part A","Look at part B"]},
  activity:{label:"View its behavior",options:["Watch behavior A","Watch behavior B"]}
};
const Places = {
  meadow: {place:"Willow Meadow",name:"Zorp",subject:"Zorp",plural:"Zorps",
    discoveries:{inside:["chambers","fan"],activity:["behavior","purpose"]},
    parts:{
      chambers:["Chambers","Having a bead that moves through chambers inside",.38],
      fan:["Fan","Having a fan that opens and closes inside",.38],
      behavior:["Flight","Flying in circles",.54],purpose:["Flowers","Helping flowers grow",.53]
    }},
  workshop: {place:"Village Workshop",name:"Reed device",subject:"the object",plural:"these devices",
    discoveries:{inside:["rollers","shuttle"],activity:["behavior","purpose"]},
    parts:{
      rollers:["Rollers","Having grooved rollers that turn inside",.38],
      shuttle:["Shuttle","Having a shuttle that slides along rails inside",.38],
      behavior:["Ring","Spinning a ring",.29],purpose:["Cord","Making cord for people",.84]
    }}
};
const VisitWords = {
  assignment:["I’m Rowan, and I’d like you to explore an animal and an object.",
    "After each visit, tell me the most important thing I should know to understand what it is."],
  preview:(item,visit)=>visit===1?["You can look inside or watch what it does.",
    "Each has two things to explore, and you can start wherever you like.",
    "Shut the window so I can’t watch while you explore."]:["Here’s our next stop. Shut the window before you explore."],
  message:"What’s the most important thing I should know to understand what this is?",
  best:item=>"If someone asked you what "+item.plural+" are for, which answer do you think is the best one?"
};
const LiftControls = {
  preview:{label:"Shut the window",event:"window_shut"},
  open_window:{label:"Open the window",event:"window_opened"}
};
function valleyAsset(path){return path;}
