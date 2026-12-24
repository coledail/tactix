interface AnalysisOptions {
    includeBrilliant?: boolean;
    includeCritical?: boolean;
    includeTricky?: boolean;
    ratings?: { white?: number; black?: number };
    includeTheory?: boolean;
}

export default AnalysisOptions;