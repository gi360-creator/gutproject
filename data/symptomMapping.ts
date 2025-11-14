
export interface SymptomMaps {
  symptomToBacteria: Map<string, { microbe: string, level: 'High' | 'Low' }[]>;
  bacteriaToSymptom: Map<string, string[]>;
}

const symptomToBacteriaList: { symptom: string, microbe: string, level: 'High' | 'Low' }[] = [
  // Constipation
  { symptom: 'Constipation', microbe: 'Faecalibacterium prausnitzii', level: 'Low' },
  { symptom: 'Constipation', microbe: 'Roseburia', level: 'Low' },
  { symptom: 'Constipation', microbe: 'Subdoligranulum', level: 'Low' },
  { symptom: 'Constipation', microbe: 'Propionate producers', level: 'Low' },
  { symptom: 'Constipation', microbe: 'Methanobrevibacter', level: 'High' },
  // Bloating
  { symptom: 'Bloating', microbe: 'Veillonella', level: 'High' },
  { symptom: 'Bloating', microbe: 'Clostridium', level: 'High' },
  { symptom: 'Bloating', microbe: 'Methanobrevibacter', level: 'High' },
  { symptom: 'Bloating', microbe: 'Lactobacillus', level: 'Low' },
  // IBS-D
  { symptom: 'IBS-D (Diarrhea dominant)', microbe: 'Campylobacter', level: 'High' },
  { symptom: 'IBS-D (Diarrhea dominant)', microbe: 'Shigella', level: 'High' },
  { symptom: 'IBS-D (Diarrhea dominant)', microbe: 'Escherichia', level: 'High' },
  { symptom: 'IBS-D (Diarrhea dominant)', microbe: 'Bifidobacterium', level: 'Low' },
  { symptom: 'IBS-D (Diarrhea dominant)', microbe: 'Lactobacillus', level: 'Low' },
  // IBS-C
  { symptom: 'IBS-C (Constipation dominant)', microbe: 'Subdoligranulum', level: 'Low' },
  { symptom: 'IBS-C (Constipation dominant)', microbe: 'Anaerostipes', level: 'Low' },
  { symptom: 'IBS-C (Constipation dominant)', microbe: 'Bifidobacterium', level: 'Low' },
  { symptom: 'IBS-C (Constipation dominant)', microbe: 'Methanobrevibacter', level: 'High' },
  // Brain Fog
  { symptom: 'Brain Fog / Low Mood / Anxiety', microbe: 'Bifidobacterium', level: 'Low' },
  { symptom: 'Brain Fog / Low Mood / Anxiety', microbe: 'Dialister', level: 'Low' },
  { symptom: 'Brain Fog / Low Mood / Anxiety', microbe: 'Lactobacillus reuteri', level: 'Low' },
  // Low Immunity
  { symptom: 'Low Immunity / Frequent Infections', microbe: 'Faecalibacterium prausnitzii', level: 'Low' },
  { symptom: 'Low Immunity / Frequent Infections', microbe: 'Bifidobacterium', level: 'Low' },
  { symptom: 'Low Immunity / Frequent Infections', microbe: 'Enterobacteriaceae', level: 'High' },
];

const buildMaps = (): SymptomMaps => {
    const symptomToBacteria = new Map<string, { microbe: string, level: 'High' | 'Low' }[]>();
    const bacteriaToSymptom = new Map<string, string[]>();

    symptomToBacteriaList.forEach(({ symptom, microbe, level }) => {
        // Populate symptomToBacteria map
        if (!symptomToBacteria.has(symptom)) {
            symptomToBacteria.set(symptom, []);
        }
        symptomToBacteria.get(symptom)!.push({ microbe, level });

        // Populate bacteriaToSymptom map
        const microbeKey = microbe.toLowerCase();
        if (!bacteriaToSymptom.has(microbeKey)) {
            bacteriaToSymptom.set(microbeKey, []);
        }
        if (!bacteriaToSymptom.get(microbeKey)!.includes(symptom)) {
            bacteriaToSymptom.get(microbeKey)!.push(symptom);
        }
    });

    return { symptomToBacteria, bacteriaToSymptom };
};

export const SYMPTOM_MAPPING: SymptomMaps = buildMaps();
