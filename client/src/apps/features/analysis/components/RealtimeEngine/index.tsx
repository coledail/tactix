import React, { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Chess } from "chess.js";
import { range } from "lodash-es";

import { EngineLine, pickEngineLines } from "shared/types/game/position/EngineLine";
import LogMessage from "@/components/common/LogMessage";
import Engine from "@analysis/lib/engine";
import { createAnalysisPublisher, liveUpdateInterval } from "@analysis/lib/analysisResponsiveness";

import EngineLineInfo from "./EngineLine";
import SkeletonLine from "./SkeletonLine";
import RealtimeEngineProps from "./RealtimeEngineProps";
import * as styles from "./RealtimeEngine.module.css";

type Timeout = ReturnType<typeof setTimeout>;
const emptyLines: EngineLine[] = [];

function RealtimeEngine({
    className,
    style,
    initialPosition,
    position,
    playedUciMoves,
    config,
    cachedEngineLines,
    onEngineLines,
    onEvaluationComplete
}: RealtimeEngineProps) {
    const hydratedConfig = { ...config, lines: config.lines || 1 };

    const { t } = useTranslation("analysis");

    const engineRef = useRef<Engine>();

    const [
        realtimeResult,
        setRealtimeResult
    ] = useState<{ key: string; lines: EngineLine[] }>();

    const [ evaluationError, setEvaluationError ] = useState<string>();

    const searchKey = useMemo(() => JSON.stringify([
        initialPosition, playedUciMoves, position, hydratedConfig.version,
        hydratedConfig.depth, hydratedConfig.lines, hydratedConfig.timeLimit
    ]), [
        initialPosition, playedUciMoves, position, hydratedConfig.version,
        hydratedConfig.depth, hydratedConfig.lines, hydratedConfig.timeLimit
    ]);
    const realtimeEngineLines = realtimeResult?.key === searchKey
        ? realtimeResult.lines : emptyLines;

    // Keep a warm worker only while this engine is visible.
    useEffect(() => () => {
        engineRef.current?.terminate();
        engineRef.current = undefined;
    }, [hydratedConfig.version]);

    // Get number of lines expected to appear
    const legalMoves = useMemo(() => new Chess(position).moves().length, [position]);
    const expectedLineCount = Math.min(legalMoves, hydratedConfig.lines);

    // Calculate which lines should be displayed
    const displayedCacheLines = useMemo(() => pickEngineLines(
        position,
        cachedEngineLines || [],
        {
            count: hydratedConfig.lines,
            legalMoves,
            depth: hydratedConfig.depth,
            source: hydratedConfig.version
        }
    ), [
        position,
        legalMoves,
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
            legalMoves,
            source: hydratedConfig.version
        }
    ) || emptyLines, [position, legalMoves, realtimeEngineLines, hydratedConfig.lines, hydratedConfig.version]);

    const displayedLines = displayedCacheLines || displayedLocalLines;

    useEffect(() => (
        onEngineLines?.(displayedLines)
    ), [displayedLines]);

    const hasCache = !!displayedCacheLines;
    useEffect(() => {
        let cancelled = false;
        let timer: Timeout | undefined;
        const linePublisher = createAnalysisPublisher<EngineLine[]>(liveUpdateInterval, lines => {
            const snapshot = { key: searchKey, lines: [...lines] };
            startTransition(() => setRealtimeResult(snapshot));
        });
        setRealtimeResult(undefined);
        setEvaluationError(undefined);

        async function evaluatePosition() {
            if (cancelled) return;
            try {
                // Browsing already evaluated moves should never load a new WASM module.
                const engine = engineRef.current ??= new Engine(hydratedConfig.version);
                engine.setPosition(initialPosition, position, playedUciMoves);
                engine.setLineCount(hydratedConfig.lines);

                const lines = await engine.evaluate({
                    depth: hydratedConfig.depth,
                    timeLimit: hydratedConfig.timeLimit && hydratedConfig.timeLimit * 1000,
                    onEngineLine: (_, lines) => {
                        if (!cancelled) linePublisher.push(lines);
                    }
                });
                if (!cancelled) {
                    linePublisher.cancel();
                    setRealtimeResult({ key: searchKey, lines });
                    onEvaluationComplete?.(lines);
                }
            } catch {
                linePublisher.cancel();
                if (cancelled) return;
                engineRef.current?.terminate();
                engineRef.current = undefined;
                setEvaluationError(t("realtimeEngine.error"));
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
            linePublisher.cancel();
        };
    }, [
        searchKey,
        hasCache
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
