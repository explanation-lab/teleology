// stimuli.js preserves the exact Pilot 1 wording, categories and IDs.
const PilotMaterials = {
  version: "teleology-exp1-pilot2-willow-valley-v4",
  animals: ["A1","A2","A3","A4","A5"],
  habitats: {
    A1: {name:"Willow Meadow", x:-8, z:-12, stimulusRevision:"willow-meadow-4"},
    A2: {name:"Reedwater Lake", x:18, z:3, stimulusRevision:"reedwater-lake-6"},
    A3: {name:"Pinewood Grove", x:-22, z:-6, stimulusRevision:"pinewood-grove-7"},
    A4: {name:"Copper Ridge", x:-17, z:-24, stimulusRevision:"copper-ridge-6"},
    A5: {name:"Echo Cave", x:16, z:-17, stimulusRevision:"echo-cave-5"},
  },
  plural: animal => animal.name==="Dax"?"Daxes":animal.name+"s",
  welcome: "Welcome to Willow Valley! You’ll meet five new kinds of animals and learn about their different features. After each visit, tell us what you think that kind of animal is for.",
  travel: habitat => `Let’s follow the path to ${habitat.name}.`,
  intro: (animal, habitat) => `This is ${habitat.name}. These animals are called ${PilotMaterials.plural(animal)}. Let’s watch this one.`,
  clip: (animal, feature) => `${PilotMaterials.plural(animal)} ${feature.introText}.`,
  instructions: animal => `Now that you know about ${PilotMaterials.plural(animal)}, we want to see what you think ${PilotMaterials.plural(animal)} are for. Tap thumbs-up to say yes or thumbs-down to say no.`,
  question: (animal, feature) => `Do you think ${PilotMaterials.plural(animal)} are for ${feature.text}?`,
  best: animal => `If someone asked you what ${PilotMaterials.plural(animal)} are for, which answer do you think is the best one?`,
  choosePicture: "Tap one picture.",
  // Emphasize the grammatical purpose word only when rendering a plain-text prompt.
  purposeHTML: prompt => prompt.replace(" are for"," are <strong><em>for</em></strong>"),
  meadowFile: "meadow.glb?v=96b268e1cab2",
  castFile: "animals.glb?v=db840ae66f29",
  file: (animal, name) => {
    const revision=PilotMaterials.habitats[animal.id].stimulusRevision;
    return `media/${animal.id}/${name}`+(revision?"?v="+encodeURIComponent(revision):"");
  },
  // Frame numbers (24 fps) of the picture buttons taken from the approved review cuts.
  approvedFrames: {E1:98,H1:99,E2:109,H2:110,E3:54,H3:90,E4:96,H4:123,E5:34,H5:114},
  featureFile(animal,id,ext,variant=""){
    if(Object.hasOwn(this.approvedFrames,id)){
      const set=id==="H1"?"zorp":"valley";
      return `comparisons/${set}/${id}-after.${ext}?v=${this.habitats[animal.id].stimulusRevision}`;
    }
    return this.file(animal,variant+id+"."+ext);
  },
  asset: path => window.ValleyAssets?.url(path) ?? path,
  stillTimes: {B1:2.90,E1:4.16,N1:3.20,H1:4.64, B2:3.47,E2:2.34,N2:2.85,H2:4.10, B3:2.083,E3:1.83,N3:1.90,H3:3.12, B4:2.70,E4:3.46,N4:3.84,H4:2.98, B5:2.72,E5:1.43,N5:3.60,H5:4.625},
};
