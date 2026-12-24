import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Chess } from "chess.js";
import { range } from "lodash-es";

import { EngineLine } from "shared/types/game/position/EngineLine";
import { pickEngineLines } from "shared/types/game/position/EngineLine";
import LogMessage from "@/components/common/LogMessage";
import Engine from "@analysis/lib/engine";

import EngineLineInfo from "./EngineLine";
import SkeletonLine from "./SkeletonLine";
import RealtimeEngineProps from "./RealtimeEngineProps";
import * as styles from "./RealtimeEngine.module.css";

type Timeout = ReturnType<typeof setTimeout>;

function RealtimeEngine({
    className,
    style,
    initialPosition,
    playedUciMoves,
    config,
    cachedEngineLines,
    onEngineLines,
    onEvaluationStart,
    onEvaluationComplete
}: RealtimeEngineProps) {
    const hydratedConfig = { ...config, lines: config.lines || 1 };

    const { t } = useTranslation("analysis");

    const engineRef = useRef<Engine>();

    const [
        realtimeEngineLines,
        setRealtimeEngineLines
    ] = useState<EngineLine[]>([]);

    const [ evaluationError, setEvaluationError ] = useState<string>();

    const position = useMemo(() => {
        const board = new Chess(initialPosition);
        if (!playedUciMoves) return initialPosition;

        for (const uciMove of playedUciMoves) {
            try {
                board.move(uciMove);
            } catch {
                return initialPosition;
            }
        }

        return board.fen();
    }, [initialPosition, playedUciMoves]);

    // Keep a warm worker only while this engine is visible.
    useEffect(() => () => {
        engineRef.current?.terminate();
        engineRef.current = undefined;
    }, [hydratedConfig.version]);

    // Get number of lines expected to appear
    const expectedLineCount = useMemo(() => Math.min(
        new Chess(position).moves().length,
        hydratedConfig.lines
    ), [position, hydratedConfig.lines]);

    // Calculate which lines should be displayed
    const displayedCacheLines = useMemo(() => pickEngineLines(
        position,
        cachedEngineLines || [],
        {
            count: hydratedConfig.lines,
            depth: hydratedConfig.depth,
            source: hydratedConfig.version
        }
    ), [
        position,
        cachedEngineLines,
        hydratedConfig.lines,
        hydratedConfig.depth,
        hydratedConfig.version
    ]);

    const displayedLocalLines = useMemo(() => pickEngineLines(
        position,
        realtimeEngineLines,
        {
            count: hydratedConfig.lines,
            source: hydratedConfig.version
        }
    ) || [], [position, realtimeEngineLines, hydratedConfig.lines, hydratedConfig.version]);

    const displayedLines = displayedCacheLines || displayedLocalLines;

    useEffect(() => (
        onEngineLines?.(displayedLines)
    ), [displayedLines]);

    const hasCache = !!displayedCacheLines;
    useEffect(() => {
        let cancelled = false;
        let timer: Timeout | undefined;
        setRealtimeEngineLines([]);
        setEvaluationError(undefined);

        async function evaluatePosition() {
            if (cancelled) return;
            try {
                // Browsing already evaluated moves should never load a new WASM module.
                const engine = engineRef.current ??= new Engine(hydratedConfig.version);
                engine.setPosition(initialPosition, playedUciMoves);
                engine.setLineCount(hydratedConfig.lines);
                onEvaluationStart?.();

                const lines = await engine.evaluate({
                    depth: hydratedConfig.depth,
                    timeLimit: hydratedConfig.timeLimit && hydratedConfig.timeLimit * 1000,
                    onEngineLine: line => {
                        if (!cancelled) setRealtimeEngineLines(prev => [...prev, line]);
                    }
                });
                if (!cancelled) onEvaluationComplete?.(lines);
            } catch {
                if (!cancelled) setEvaluationError(t("realtimeEngine.error"));
            }
        }

        async function queueEvaluation() {
            await engineRef.current?.stopEvaluation();
            if (!cancelled && !hasCache) timer = setTimeout(evaluatePosition, 400);
        }

        queueEvaluation().catch(() => {
            if (!cancelled) setEvaluationError(t("realtimeEngine.error"));
        });
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [
        position,
        hasCache,
        hydratedConfig.version,
        hydratedConfig.depth,
        hydratedConfig.lines,
        hydratedConfig.timeLimit
    ]);

    return <div
        className={`${styles.wrapper} ${className}`}
        style={style}
    >
        <span className={styles.depth}>
            <span>
                {t("realtimeEngine.depth")}
            </span>

            <span>
                {displayedLines.at(0)?.depth || 0}
            </span>
        </span>

        {displayedLines.map((line, index) => <React.Fragment key={line.index}>
            <EngineLineInfo line={line} />

            {index != (displayedLines.length - 1)
                && <hr className={styles.engineLineSeparator} />
            }
        </React.Fragment>)}

        {displayedLines.at(0)?.depth != 0
            && range(
                Math.max(0, expectedLineCount - displayedLines.length)
            ).map(index => <React.Fragment key={index}>
                <hr className={styles.engineLineSeparator} />
                <SkeletonLine/>
            </React.Fragment>)
        }

        {evaluationError && <LogMessage>
            {evaluationError}
        </LogMessage>}
    </div>;
}

export default RealtimeEngine;
