export type GaslightingTechnique = {
  name: string;
  description: string;
  examples: string[];
  severity: 'low' | 'medium' | 'high';
};

export type AnalysisResult = {
  summary: string;
  detectedTechniques: {
    technique: string;
    quote: string;
    explanation: string;
    suggestion: string;
    severity: 'low' | 'medium' | 'high';
  }[];
  overallRating: number; // 0-10, where 10 is heavy gaslighting
  reassurance: string;
};
