
export interface MicrobeMasterRecord {
  genus: string;
  species_hint: string;
  bacterium_id: string;
  role: string;
  cat_polarity: 'LowWorse' | 'HighWorse' | 'Bidirectional';
  priority_tier: 'A' | 'B' | 'C';
  functions: string;
  risk_tags: string;
  symptom_links: string;
  diet_reco: string;
  lifestyle_reco: string;
  notes: string;
  ref_ids: string;
  evidence_level: 'High' | 'Moderate' | 'Emerging';
  w_scfa: number;
  w_5ht: number;
  w_gaba: number;
  w_da: number;
  w_detox: number;
}

export const GUT_MASTER_SHEET: MicrobeMasterRecord[] = [
    {
        "genus": "Akkermansia",
        "species_hint": "Akkermansia muciniphila",
        "bacterium_id": "akkermansia_muciniphila",
        "role": "Beneficial",
        "cat_polarity": "LowWorse",
        "priority_tier": "A",
        "functions": "GI,WEIGHT,SUGAR",
        "risk_tags": "insulin_resistance",
        "symptom_links": "sugar_cravings;weight_gain",
        "diet_reco": "Increase polyphenols & prebiotic fibers (e.g., berries, green tea).",
        "lifestyle_reco": "Consistent sleep schedule.",
        "notes": "Key mucin-degrading bacterium that strengthens the gut lining. Low levels are strongly linked to metabolic syndrome and obesity.",
        "ref_ids": "Derrien et al, 2017",
        "evidence_level": "High",
        "w_scfa": 0.2,
        "w_5ht": 0,
        "w_gaba": 0,
        "w_da": 0.1,
        "w_detox": 0
    },
    {
        "genus": "Faecalibacterium",
        "species_hint": "Faecalibacterium prausnitzii",
        "bacterium_id": "faecalibacterium_prausnitzii",
        "role": "Beneficial",
        "cat_polarity": "LowWorse",
        "priority_tier": "A",
        "functions": "GI,IMMUNITY",
        "risk_tags": "ibs,inflammation",
        "symptom_links": "constipation;low_immunity",
        "diet_reco": "Increase resistant starch and soluble fibre (e.g., cooled rice, green bananas, oats).",
        "lifestyle_reco": "Reduce chronic stress.",
        "notes": "A cornerstone of a healthy gut. Major producer of butyrate, a key anti-inflammatory molecule that fuels colon cells.",
        "ref_ids": "Miquel et al, 2013",
        "evidence_level": "High",
        "w_scfa": 1,
        "w_5ht": 0.1,
        "w_gaba": 0,
        "w_da": 0,
        "w_detox": 0
    },
    {
        "genus": "Bifidobacterium",
        "species_hint": "",
        "bacterium_id": "bifidobacterium",
        "role": "Beneficial",
        "cat_polarity": "LowWorse",
        "priority_tier": "A",
        "functions": "GI,IMMUNITY,MENTAL",
        "risk_tags": "ibs",
        "symptom_links": "ibs_d;ibs_c;skin_issues;brain_fog",
        "diet_reco": "Include prebiotic fibers like inulin and FOS (onions, garlic, asparagus).",
        "lifestyle_reco": "Incorporate fermented foods like yogurt and kefir.",
        "notes": "Crucial for digesting fiber, producing vitamins, and defending against pathogens. Supports mental well-being through the gut-brain axis.",
        "ref_ids": "O'Callaghan & van Sinderen, 2016",
        "evidence_level": "High",
        "w_scfa": 0.3,
        "w_5ht": 0.1,
        "w_gaba": 0.5,
        "w_da": 0,
        "w_detox": 0
    },
    {
        "genus": "Roseburia",
        "species_hint": "",
        "bacterium_id": "roseburia",
        "role": "Beneficial",
        "cat_polarity": "LowWorse",
        "priority_tier": "B",
        "functions": "GI,IMMUNITY",
        "risk_tags": "ibs,inflammation",
        "symptom_links": "constipation",
        "diet_reco": "Consume inulin-rich foods and walnuts.",
        "lifestyle_reco": "Ensure adequate hydration.",
        "notes": "Another important butyrate producer that supports gut barrier function and immune balance. Sensitive to dietary changes.",
        "ref_ids": "Tamanai-Shacoori et al, 2017",
        "evidence_level": "High",
        "w_scfa": 0.9,
        "w_5ht": 0,
        "w_gaba": 0,
        "w_da": 0,
        "w_detox": 0
    },
    {
        "genus": "Lactobacillus",
        "species_hint": "",
        "bacterium_id": "lactobacillus",
        "role": "Beneficial",
        "cat_polarity": "LowWorse",
        "priority_tier": "B",
        "functions": "GI,IMMUNITY,MENTAL",
        "risk_tags": "",
        "symptom_links": "bloating;ibs_d;acid_reflux",
        "diet_reco": "Eat fermented foods like yogurt, kefir, kimchi, and sauerkraut.",
        "lifestyle_reco": "Consider a high-quality probiotic supplement.",
        "notes": "Produces lactic acid, which helps maintain an acidic gut environment that inhibits pathogens. Species have diverse roles.",
        "ref_ids": "Walter, 2018",
        "evidence_level": "Moderate",
        "w_scfa": 0.1,
        "w_5ht": 0.5,
        "w_gaba": 0.4,
        "w_da": 0,
        "w_detox": 0
    },
    {
        "genus": "Escherichia",
        "species_hint": "Escherichia-Shigella",
        "bacterium_id": "escherichia_shigella",
        "role": "Opportunist",
        "cat_polarity": "HighWorse",
        "priority_tier": "B",
        "functions": "GI,IMMUNITY",
        "risk_tags": "inflammation",
        "symptom_links": "ibs_d;acid_reflux",
        "diet_reco": "Avoid processed foods high in simple sugar.",
        "lifestyle_reco": "Practice good food hygiene.",
        "notes": "Most strains are harmless, but overgrowth of certain strains can drive inflammation and increase intestinal permeability.",
        "ref_ids": "Kaper et al, 2004",
        "evidence_level": "High",
        "w_scfa": 0,
        "w_5ht": 0,
        "w_gaba": 0,
        "w_da": 0,
        "w_detox": 0.2
    },
    {
        "genus": "Clostridium",
        "species_hint": "",
        "bacterium_id": "clostridium",
        "role": "Opportunist",
        "cat_polarity": "HighWorse",
        "priority_tier": "C",
        "functions": "GI",
        "risk_tags": "",
        "symptom_links": "bloating;skin_issues",
        "diet_reco": "Ensure adequate fiber intake to support beneficial microbes.",
        "lifestyle_reco": "Avoid unnecessary antibiotic use.",
        "notes": "A very large and diverse genus. While some species are pathogenic (e.g., C. difficile), most gut clostridia are beneficial butyrate producers. High levels of specific species can be problematic.",
        "ref_ids": "Human Microbiome Project, 2012",
        "evidence_level": "Moderate",
        "w_scfa": 0.5,
        "w_5ht": 0,
        "w_gaba": 0,
        "w_da": 0,
        "w_detox": 0.1
    },
    {
        "genus": "Methanobrevibacter",
        "species_hint": "",
        "bacterium_id": "methanobrevibacter",
        "role": "Opportunist",
        "cat_polarity": "HighWorse",
        "priority_tier": "B",
        "functions": "GI",
        "risk_tags": "ibs",
        "symptom_links": "constipation;bloating;ibs_c;weight_gain",
        "diet_reco": "Reduce intake of refined carbs and saturated fats.",
        "lifestyle_reco": "Increase water and fiber intake to promote motility.",
        "notes": "An archaeon, not a bacterium. Produces methane gas, which can slow down gut transit time, leading to constipation and bloating.",
        "ref_ids": "Ghoshal et al, 2016",
        "evidence_level": "High",
        "w_scfa": 0,
        "w_5ht": 0,
        "w_gaba": 0,
        "w_da": 0,
        "w_detox": 0
    }
];
