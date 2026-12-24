import AnalysisOptions from "shared/lib/reporter/types/AnalysisOptions";
import useSettingsStore from "@/stores/SettingsStore";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";

export default function useReportOptions(): AnalysisOptions {
    const settings = useSettingsStore(state => state.settings.analysis);
    const players = useAnalysisGameStore(state => state.analysisGame.players);
    const included = settings.classifications.included;
    return {
        includeBrilliant: included.brilliant && settings.engine.lines >= 2,
        includeCritical: included.critical,
        includeTheory: included.theory,
        includeTricky: included.tricky && settings.engine.lines >= 2,
        ratings: { white: players.white.rating, black: players.black.rating }
    };
}
