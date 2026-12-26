import { useMemo } from "react";
import type { Arrow } from "@analysis/components/Board/BoardProps";

import { Classification } from "shared/constants/Classification";
import { parseUciMove } from "shared/lib/utils/chess";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";
import { classificationColours } from "@analysis/constants/classifications";
import EngineArrowType from "@analysis/constants/EngineArrowType";
import useSettingsStore from "@/stores/SettingsStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useRealtimeEngineStore from "@analysis/stores/RealtimeEngineStore";

const continuationArrowColour = "var(--color-continuation-arrow)";
const alternativeArrowColour = classificationColours[Classification.BEST];

function useSuggestionArrows(): Arrow[] {
    const type = useSettingsStore(state => state.settings.analysis.engine.suggestionArrows);
    const node = useAnalysisBoardStore(state => state.currentStateTreeNode);
    const continuation = useRealtimeEngineStore(state =>
        type === EngineArrowType.TOP_CONTINUATION
            ? state.displayedEngineLines.at(0)?.moves.at(0)?.uci : undefined
    );
    const alternative = type === EngineArrowType.TOP_ALTERNATIVE && node.parent
        ? getTopEngineLine(node.parent.state.engineLines)?.moves.at(0)?.uci : undefined;

    return useMemo(() => {
        const uci = continuation ?? alternative;
        if (!uci) return [];
        const { from, to } = parseUciMove(uci);
        return [[from, to, continuation ? continuationArrowColour : alternativeArrowColour]];
    }, [continuation, alternative]);
}

export default useSuggestionArrows;
