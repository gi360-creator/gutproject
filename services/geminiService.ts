
import { GoogleGenAI, Type } from "@google/genai";
import { GUT_MASTER_SHEET, MicrobeMasterRecord } from "../data/gutMasterSheet";
import { SYMPTOM_MAPPING, SymptomMaps } from "../data/symptomMapping";

// ##################################################################################
// HELPER FUNCTIONS
// ##################################################################################

const parseJsonFromResponse = <T>(text: string): T => {
  const trimmedText = text.trim();
  const jsonText = trimmedText.startsWith('```json') 
    ? trimmedText.replace(/^```json\n?/, '').replace(/```$/, '') 
    : trimmedText;
  try {
    return JSON.parse(jsonText) as T;
  } catch (error) {
    console.error("Failed to parse JSON:", jsonText);
    throw new Error("Invalid JSON format received from the model.");
  }
};

// ##################################################################################
// TYPE DEFINITIONS
// ##################################################################################

interface FilePart {
  inlineData: { mimeType: string; data: string; };
}

export interface FinalReport {
  coverPage: {
    patientName: string;
    age: string;
    gender: string;
    reportId: string;
    testDate: string;
    sampleId: string;
    licenseNote: string;
    disclaimer: string;
    footer: string;
  };
  aboutReport: {
    keyText: string;
    validationText: string;
    regulatoryText: string;
  };
  microbialSummary: Array<{
    microbe: string;
    status: 'Low' | 'High';
    role: 'Beneficial' | 'Opportunist' | 'Neutral';
    interpretation: string;
    severity: 'Critical' | 'Important' | 'Monitor' | 'Balanced';
  }>;
  bodyFunctionDashboard: {
    scores: Array<{
      name: string;
      score: number; // This will be a percentage for the UI bar
      level: 'Good' | 'Needs Work' | 'At Risk';
    }>;
    narrative: string;
  };
  functionalPathways: {
    pathways: Array<{
      pathway: string;
      functionInBody: string;
      score: number; // 0-10 scale
      color: string;
      exampleMicrobes: string;
    }>;
    narrative: string;
  };
  symptomRootCause: {
    mappings: Array<{
      reportedSymptom: string;
      likelyGutDriver: string;
      functionalInsight: string;
    }>;
    summaryParagraph: string;
  };
  dietaryLifestyleGuidance: {
    guidanceTable: Array<{
      goal: string;
      action: string;
      examples: string;
      icon: 'Add' | 'Avoid' | 'Supportive';
    }>;
    lifestyleTips: string;
  };
  threePhasePlan: {
    phases: Array<{
      phase: string;
      duration: string;
      focus: string;
      keyActions: string;
    }>
  };
  riskOutlook: {
    risks: Array<{
      name: string;
      score: number; // 0-100 scale
    }>;
    narrative: string;
  };
  clinicalValidation: {
    validationStatement: string;
    technologyStatement: string;
    references: string[];
  };
  disclaimerAndContact: {
    textBlocks: string[];
  };
}

interface ImbalancedMicrobe {
  name: string;
  level: 'High' | 'Low';
  data: MicrobeMasterRecord | null;
  mps: number;
  band: 'Critical' | 'Important' | 'Monitor' | 'Minor';
  symptomLinks: string[];
  patientSymptomMatch: boolean;
}

interface ProcessedReportData {
  patientDetails: {
    name: string;
    age: string;
    gender: string;
    reportId: string;
    testDate: string;
    sampleId: string;
  };
  patientSymptoms: string[];
  imbalancedMicrobes: ImbalancedMicrobe[];
  bodyFunctionScores: FinalReport['bodyFunctionDashboard']['scores'];
  functionalPathwayScores: { pathway: string; score: number }[];
  riskScores: { risk: string; score: number }[];
  topSymptoms: string[];
}

// ##################################################################################
// DATA PARSERS (Using new data structure)
// ##################################################################################

const getMasterSheetMap = (): Map<string, MicrobeMasterRecord> => {
    const map = new Map<string, MicrobeMasterRecord>();
    GUT_MASTER_SHEET.forEach(record => {
        map.set(record.genus.toLowerCase(), record);
    });
    return map;
};

const getSymptomMaps = (): SymptomMaps => {
    return SYMPTOM_MAPPING;
};


// ##################################################################################
// NEW LOGIC ENGINE
// ##################################################################################

const calculateMps = (
  microbe: ImbalancedMicrobe,
  patientSymptoms: string[]
): number => {
    if (!microbe.data) return 0;
    
    const { priority_tier, cat_polarity, functions, symptom_links } = microbe.data;

    // 1. Tier Score
    const tierScore = priority_tier === 'A' ? 3 : priority_tier === 'B' ? 2 : 1;

    // 2. Polarity Bonus
    let polarityBonus = 0;
    const isProblematicHigh = microbe.level === 'High' && (cat_polarity === 'HighWorse' || cat_polarity === 'Bidirectional');
    const isProblematicLow = microbe.level === 'Low' && (cat_polarity === 'LowWorse' || cat_polarity === 'Bidirectional');
    if (isProblematicHigh || isProblematicLow) {
        polarityBonus = 2;
    }

    // 3. Function Bonus
    const functionCount = functions.split(',').filter(Boolean).length;
    const functionBonus = functionCount > 0 ? (functionCount > 1 ? 1 : 0.5) : 0;

    // 4. Symptom Bonus
    const symptomLinkCount = symptom_links.split(';').filter(Boolean).length;
    let symptomBonus = 0;
    if (symptomLinkCount >= 3) symptomBonus = 1.5;
    else if (symptomLinkCount === 2) symptomBonus = 1.0;
    else if (symptomLinkCount === 1) symptomBonus = 0.5;

    // 5. Patient Symptom Bonus
    let patientSymptomBonus = 0;
    if (microbe.patientSymptomMatch) {
       patientSymptomBonus = 1; // Extra point if patient reported a linked symptom
    }
    
    return tierScore + polarityBonus + functionBonus + symptomBonus + patientSymptomBonus;
};

const getMpsBand = (mps: number): ImbalancedMicrobe['band'] => {
    if (mps >= 6) return 'Critical';
    if (mps >= 4) return 'Important';
    if (mps >= 2) return 'Monitor';
    return 'Minor';
};

const calculateBodyFunctionScores = (imbalancedMicrobes: ImbalancedMicrobe[]): FinalReport['bodyFunctionDashboard']['scores'] => {
    const functionMap: { [key: string]: number } = {
        'GI': 0, 'IMMUNITY': 0, 'MENTAL': 0, 'WEIGHT': 0, 'SUGAR': 0
    };

    imbalancedMicrobes.forEach(microbe => {
        if (microbe.data) {
            const microbeFunctions = microbe.data.functions.toUpperCase().split(',').map(f => f.trim());
            microbeFunctions.forEach(func => {
                if (func in functionMap) {
                    functionMap[func] += microbe.mps;
                }
            });
        }
    });

    const functionNames: { [key: string]: string } = {
        'GI': 'Digestive Health (GI)',
        'IMMUNITY': 'Immune Resilience',
        'MENTAL': 'Mental & Mood Balance',
        'WEIGHT': 'Weight & Metabolism',
        'SUGAR': 'Sugar Regulation'
    };

    return Object.entries(functionMap).map(([key, score]) => {
        let level: 'Good' | 'Needs Work' | 'At Risk';
        if (score >= 8) level = 'At Risk';
        else if (score >= 4) level = 'Needs Work';
        else level = 'Good';

        // Normalize score to 0-100 for UI bar. Assume max possible score is ~20 for scaling.
        const normalizedScore = Math.min(100, (score / 20) * 100);

        return { name: functionNames[key], score: normalizedScore, level };
    });
};


const processReportData = (
  initialData: { high: string[], low: string[], patientName: string, age: string, gender: string, reportId: string, testDate: string, sampleId: string },
  patientSymptomsStr: string,
  masterSheetMap: Map<string, MicrobeMasterRecord>,
  symptomMaps: SymptomMaps
): ProcessedReportData => {

  const patientSymptoms = patientSymptomsStr.toLowerCase().split(',').map(s => s.trim()).filter(Boolean);

  const imbalancedList = [
      ...initialData.high.map(name => ({ name, level: 'High' as const })),
      ...initialData.low.map(name => ({ name, level: 'Low' as const }))
  ];
  
  let allImbalancedMicrobes: ImbalancedMicrobe[] = imbalancedList.map(({ name, level }) => {
    const data = masterSheetMap.get(name.toLowerCase()) || null;
    const symptomLinks = symptomMaps.bacteriaToSymptom.get(name.toLowerCase()) || [];

    const patientSymptomMatch = symptomLinks.some(link => patientSymptoms.includes(link.toLowerCase()));
    
    return { name, level, data, mps: 0, band: 'Minor', symptomLinks, patientSymptomMatch };
  });

  allImbalancedMicrobes.forEach(microbe => {
      microbe.mps = calculateMps(microbe, patientSymptoms);
      microbe.band = getMpsBand(microbe.mps);
  });
  
  allImbalancedMicrobes.sort((a,b) => b.mps - a.mps);
  
  const bodyFunctionScores = calculateBodyFunctionScores(allImbalancedMicrobes);

  return {
    patientDetails: { name: initialData.patientName, age: initialData.age, gender: initialData.gender, reportId: initialData.reportId, testDate: initialData.testDate, sampleId: initialData.sampleId },
    patientSymptoms,
    imbalancedMicrobes: allImbalancedMicrobes,
    bodyFunctionScores,
    functionalPathwayScores: [], 
    riskScores: [],
    topSymptoms: [],
  };
};

const createFinalReportPrompt = (data: ProcessedReportData): string => {
  return `
# ROLE: Expert Microbiome Scientist & Medical Writer
# GOAL: Generate a comprehensive, 20-page patient-friendly gut health report in a structured JSON format. You MUST adhere strictly to the provided JSON schema and instructions. All narratives must be synthesized from the provided pre-calculated data and align with the specified content for each page.

# PRE-CALCULATED PATIENT DATA
---
[PATIENT_DETAILS]: ${JSON.stringify(data.patientDetails)}
[PATIENT_SYMPTOMS_REPORTED]: ${data.patientSymptoms.join(', ') || 'None reported'}
[BODY_FUNCTION_SCORES]: ${JSON.stringify(data.bodyFunctionScores)}
[IMBALANCED_MICROBES_DATA]:
${data.imbalancedMicrobes.map(b => `- ${b.name} (Level: ${b.level}, MPS: ${b.mps.toFixed(1)}, Severity: ${b.band}, Role: ${b.data?.role || 'N/A'}, Functions: ${b.data?.functions || 'N/A'}, Linked Symptoms: ${b.symptomLinks.join(', ') || 'none'}, Patient Symptom Match: ${b.patientSymptomMatch})`).join('\n')}
---

# TASK: GENERATE THE FULL REPORT AS A JSON OBJECT
Based *only* on the data above, populate a JSON object that strictly follows the schema provided in the API call's 'config.responseSchema'. Synthesize all narratives and explanations for each section to create a cohesive report that follows the specified structure.

## Content Instructions for JSON sections:

- **coverPage**: Populate with the exact data from [PATIENT_DETAILS].
  - licenseNote: "CDSCO Form MD-5 (MFG/IVD/2024/000087)"
  - disclaimer: "Functional diagnostic for clinician interpretation only."
  - footer: "Contact info + QR for re-test portal"
- **aboutReport**: Write key texts based on the general purpose of a gut microbiome test.
  - keyText: "Your gut is home to trillions of bacteria that influence digestion, metabolism, immunity, mood and energy. Gut Intelligence 360™ analyzes over 150 types of these bacteria to translate their patterns into actionable insights for better health."
  - validationText: "Validated by AIIMS & NISER under an ICMR-approved study on targeted microbiome modulation."
  - regulatoryText: "Test powered by MicrobioTx Gut Function Technology (GFT), licensed by CDSCO for Class B diagnostic use."
- **microbialSummary**: (Pages 3-4) Create an array for the top 10-12 most significant imbalanced microbes (highest MPS).
  - microbe, status ('Low'/'High'), role, interpretation (concise explanation), severity ('Critical', 'Important', 'Monitor', 'Balanced').
- **bodyFunctionDashboard**: (Pages 5-6) Use the pre-calculated [BODY_FUNCTION_SCORES].
  - scores: The array from [BODY_FUNCTION_SCORES].
  - narrative: A 1-2 sentence summary interpreting the scores (e.g., "Digestive and immune scores are below optimal, suggesting reduced microbial diversity and lower anti-inflammatory potential.").
- **functionalPathways**: (Pages 7-8) Summarize the 5 key biochemical pathways. Infer scores (0-10 scale) based on key microbial producers being high/low in the data.
  - pathways: An array of 5 JSON objects, one for each pathway below, with the specified color.
    - { pathway: "SCFA Production", functionInBody: "Gut-lining repair & anti-inflammation", color: "Blue", ... }
    - { pathway: "Serotonin (5-HT)", functionInBody: "Mood & gut-brain rhythm", color: "Pink", ... }
    - { pathway: "GABA Pathway", functionInBody: "Stress & calmness", color: "Teal", ... }
    - { pathway: "Dopamine Pathway", functionInBody: "Motivation & focus", color: "Violet", ... }
    - { pathway: "Detox Mechanisms", functionInBody: "Toxin clearance & metabolic support", color: "Green", ... }
  - narrative: A 1-2 sentence summary (e.g., "SCFA and Serotonin pathways appear underactive, suggesting the need for fiber and polyphenol-rich foods to support gut healing and mood.").
- **symptomRootCause**: (Pages 9-10) Connect reported symptoms to microbial drivers from the data. If no symptoms reported, list 2-3 likely symptoms based on the microbes with the highest MPS.
  - mappings: An array of 3-4 JSON objects linking a 'reportedSymptom' to a 'likelyGutDriver' and 'functionalInsight'.
  - summaryParagraph: A 1-2 sentence summary connecting the profile to symptoms.
- **dietaryLifestyleGuidance**: (Pages 11-13) Provide clear, daily actions.
  - guidanceTable: An array of 4-5 JSON objects with Goal, Action, Examples, and an 'icon' type ('Add', 'Avoid', 'Supportive').
  - lifestyleTips: A single string with 3-4 tips (e.g., "Sleep 7–8 hours, reduce stress, light exercise daily.").
- **threePhasePlan**: (Pages 14-16) Create a 3-phase patient intervention plan.
  - phases: An array of 3 JSON objects with the exact phase names, durations, focus, and key actions below.
    - { phase: "1. Reset & Repair", duration: "Days 0-30", focus: "Address critical imbalances", keyActions: "Eliminate trigger foods; start probiotic support." }
    - { phase: "2. Rebuild Diversity", duration: "Days 30-90", focus: "Reintroduce beneficial fibers", keyActions: "Add prebiotics, polyphenol foods." }
    - { phase: "3. Sustain & Balance", duration: "Beyond 90 days", focus: "Maintain long-term stability", keyActions: "Continue diverse diet, retake test in 12 weeks." }
- **riskOutlook**: (Page 17) Show potential future concerns. Infer risk levels (0-100 score) based on the presence of risk-tagged microbes.
  - risks: An array of JSON objects for top risks: "IBS", "Metabolic Syndrome", "Fatty Liver", "Insulin Resistance", "Low Mood".
  - narrative: A summary sentence (e.g., "Microbial patterns suggest a higher predisposition towards IBS and mild metabolic stress; early dietary intervention is recommended.").
- **clinicalValidation**: (Page 18) Provide scientific credibility.
  - validationStatement: "Validated by AIIMS & NISER under ICMR study on targeted microbiome modulation."
  - technologyStatement: "Test powered by MicrobioTx Gut Function Technology (GFT), licensed by CDSCO for Class B diagnostic use."
  - references: An array of 3-5 strings containing real, relevant peer-reviewed citations for gut microbiota and health.
- **disclaimerAndContact**: (Pages 19-20) Provide legal and follow-up text.
  - textBlocks: An array of strings with the exact text: "This report is for functional health insight only and is not a diagnosis or prescription.", "Interpretation should be done by a qualified clinician.", "All data handled under HIPAA and CDSCO privacy standards.", "Contact details for support and retake options."
`;
}

const finalReportSchema = {
  type: Type.OBJECT,
  properties: {
    coverPage: {
      type: Type.OBJECT,
      properties: {
        patientName: { type: Type.STRING },
        age: { type: Type.STRING },
        gender: { type: Type.STRING },
        reportId: { type: Type.STRING },
        testDate: { type: Type.STRING },
        sampleId: { type: Type.STRING },
        licenseNote: { type: Type.STRING },
        disclaimer: { type: Type.STRING },
        footer: { type: Type.STRING },
      },
      required: ['patientName', 'age', 'gender', 'reportId', 'testDate', 'sampleId', 'licenseNote', 'disclaimer', 'footer']
    },
    aboutReport: {
      type: Type.OBJECT,
      properties: {
        keyText: { type: Type.STRING },
        validationText: { type: Type.STRING },
        regulatoryText: { type: Type.STRING },
      },
      required: ['keyText', 'validationText', 'regulatoryText']
    },
    microbialSummary: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          microbe: { type: Type.STRING },
          status: { type: Type.STRING },
          role: { type: Type.STRING },
          interpretation: { type: Type.STRING },
          severity: { type: Type.STRING },
        },
        required: ['microbe', 'status', 'role', 'interpretation', 'severity']
      }
    },
    bodyFunctionDashboard: {
      type: Type.OBJECT,
      properties: {
        scores: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              score: { type: Type.NUMBER },
              level: { type: Type.STRING },
            },
            required: ['name', 'score', 'level']
          }
        },
        narrative: { type: Type.STRING },
      },
      required: ['scores', 'narrative']
    },
    functionalPathways: {
      type: Type.OBJECT,
      properties: {
        pathways: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              pathway: { type: Type.STRING },
              functionInBody: { type: Type.STRING },
              score: { type: Type.NUMBER },
              color: { type: Type.STRING },
              exampleMicrobes: { type: Type.STRING },
            },
            required: ['pathway', 'functionInBody', 'score', 'color', 'exampleMicrobes']
          }
        },
        narrative: { type: Type.STRING },
      },
      required: ['pathways', 'narrative']
    },
    symptomRootCause: {
      type: Type.OBJECT,
      properties: {
        mappings: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              reportedSymptom: { type: Type.STRING },
              likelyGutDriver: { type: Type.STRING },
              functionalInsight: { type: Type.STRING },
            },
            required: ['reportedSymptom', 'likelyGutDriver', 'functionalInsight']
          }
        },
        summaryParagraph: { type: Type.STRING },
      },
      required: ['mappings', 'summaryParagraph']
    },
    dietaryLifestyleGuidance: {
      type: Type.OBJECT,
      properties: {
        guidanceTable: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              goal: { type: Type.STRING },
              action: { type: Type.STRING },
              examples: { type: Type.STRING },
              icon: { type: Type.STRING },
            },
            required: ['goal', 'action', 'examples', 'icon']
          }
        },
        lifestyleTips: { type: Type.STRING },
      },
      required: ['guidanceTable', 'lifestyleTips']
    },
    threePhasePlan: {
      type: Type.OBJECT,
      properties: {
        phases: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              phase: { type: Type.STRING },
              duration: { type: Type.STRING },
              focus: { type: Type.STRING },
              keyActions: { type: Type.STRING },
            },
            required: ['phase', 'duration', 'focus', 'keyActions']
          }
        }
      },
      required: ['phases']
    },
    riskOutlook: {
      type: Type.OBJECT,
      properties: {
        risks: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              score: { type: Type.NUMBER },
            },
            required: ['name', 'score']
          }
        },
        narrative: { type: Type.STRING },
      },
      required: ['risks', 'narrative']
    },
    clinicalValidation: {
      type: Type.OBJECT,
      properties: {
        validationStatement: { type: Type.STRING },
        technologyStatement: { type: Type.STRING },
        references: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        },
      },
      required: ['validationStatement', 'technologyStatement', 'references']
    },
    disclaimerAndContact: {
      type: Type.OBJECT,
      properties: {
        textBlocks: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        },
      },
      required: ['textBlocks']
    },
  },
  required: [
    'coverPage',
    'aboutReport',
    'microbialSummary',
    'bodyFunctionDashboard',
    'functionalPathways',
    'symptomRootCause',
    'dietaryLifestyleGuidance',
    'threePhasePlan',
    'riskOutlook',
    'clinicalValidation',
    'disclaimerAndContact',
  ]
};

// ##################################################################################
// MAIN GEMINI SERVICE
// ##################################################################################

const API_KEY = process.env.API_KEY;
if (!API_KEY) throw new Error("API_KEY environment variable not set");
const ai = new GoogleGenAI({ apiKey: API_KEY });

async function extractInitialDataFromPdf(fileParts: FilePart[]): Promise<{ 
  high: string[]; low: string[]; patientName: string; age: string; gender: string; reportId: string; testDate: string; sampleId: string;
}> {
  const model = 'gemini-2.5-flash';
  const prompt = `Analyze the provided gut microbiome lab report PDF. Extract the patient's full name, age, gender, report ID, test date, sample ID, and all bacteria listed as "High" or "Low". If a field is not present, return "N/A". Return ONLY a JSON object.`;

  const response = await ai.models.generateContent({
      model,
      contents: { parts: [{ text: prompt }, ...fileParts] },
      config: {
          responseMimeType: "application/json",
          responseSchema: {
              type: Type.OBJECT,
              properties: {
                  patientName: { type: Type.STRING },
                  age: { type: Type.STRING },
                  gender: { type: Type.STRING },
                  reportId: { type: Type.STRING },
                  testDate: { type: Type.STRING },
                  sampleId: { type: Type.STRING },
                  high: { type: Type.ARRAY, items: { type: Type.STRING } },
                  low: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ['patientName', 'age', 'gender', 'reportId', 'testDate', 'sampleId', 'high', 'low']
          }
      }
  });
  
  return parseJsonFromResponse(response.text);
}

export const generateGutReport = async (fileParts: FilePart[], symptoms: string): Promise<FinalReport> => {
  try {
    const initialData = await extractInitialDataFromPdf(fileParts);

    const masterSheetMap = getMasterSheetMap();
    const symptomMaps = getSymptomMaps();

    const processedData = processReportData(initialData, symptoms, masterSheetMap, symptomMaps);

    const finalReportPrompt = createFinalReportPrompt(processedData);

    const model = 'gemini-2.5-pro';
        
    const finalResponse = await ai.models.generateContent({
        model: model,
        contents: finalReportPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: finalReportSchema,
        }
    });
    
    return parseJsonFromResponse<FinalReport>(finalResponse.text);

  } catch (error) {
    console.error("Error generating gut report:", error);
    if (error instanceof Error && error.message.includes('JSON')) {
       throw new Error("The AI returned an invalid format. Please try again.");
    }
    throw new Error("Failed to generate the report due to an internal error.");
  }
};
