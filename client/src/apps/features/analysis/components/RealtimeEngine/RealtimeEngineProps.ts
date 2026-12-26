import { CSSProperties } from "react";

import { EngineLine } from "shared/types/game/position/EngineLine";
import EngineVersion from "shared/constants/EngineVersion";

interface RealtimeEngineProps {
    className?: string;
    style?: CSSProperties;
    initialPosition: string;
    position: string;
    playedUciMoves: string[];
    config: {
        version: EngineVersion;
        depth: number;
        lines?: number;
        timeLimit?: number;
    };
    cachedEngineLines?: EngineLine[];
    onEngineLines?: (lines: EngineLine[]) => void;
    onEvaluationComplete?: (lines: EngineLine[]) => void;
}

export default RealtimeEngineProps;