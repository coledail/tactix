import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import EngineVersion from "shared/constants/EngineVersion";
import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";
import Engine from "@analysis/lib/engine";
import { addAnalysisMove } from "@analysis/lib/addAnalysisMove";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import { sparPosition } from "../spar";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

export default function Spar({ root, node, jump }: ToolProps) {
    const { t } = useTranslation(["labSpar", "analysis"]);
    const busy = useAnalysisProgressStore(state => state.analysisStatus !== AnalysisStatus.INACTIVE);
    const [pending, setPending] = useState<StateTreeNode>();
    const [automatic, setAutomatic] = useState(false);
    const [depth, setDepth] = useState(8);
    const [failed, setFailed] = useState(false);
    const { moves, turn, over } = useMemo(() => sparPosition(node), [node]);

    function play(san: string) {
        const next = addAnalysisMove(node, san);
        jump(next);
        useAnalysisBoardStore.getState().dispatchCurrentNodeUpdate();
        return next;
    }

    useLayoutEffect(() => {
        if (busy || (!automatic && !pending)) return;
        useAnalysisBoardStore.setState({
            practiceMove: move => {
                if (pending || over) return false;
                setFailed(false);
                setPending(play(move.san));
                return true;
            }
        });
        return () => useAnalysisBoardStore.setState({ practiceMove: undefined });
    }, [automatic, pending, node, busy, over]);

    useEffect(() => {
        if (!pending) return;
        if (pending !== node || busy || over) {
            setPending(undefined);
            return;
        }

        let cancelled = false;
        let engine: Engine | undefined;
        async function reply() {
            try {
                engine = new Engine(EngineVersion.STOCKFISH_19_LITE);
                engine.setPosition(root.state.fen, node.state.fen, moves);
                const lines = await engine.evaluate({ depth });
                if (cancelled || useAnalysisBoardStore.getState().currentStateTreeNode !== node) return;
                const answer = getTopEngineLine(lines)?.moves[0];
                if (!answer) throw new Error("No engine reply");
                play(answer.san);
            } catch {
                if (!cancelled) setFailed(true);
            } finally {
                if (!cancelled) setPending(undefined);
            }
        }
        void reply();
        return () => {
            cancelled = true;
            engine?.terminate();
        };
    }, [pending, node, root, busy, depth, over, moves]);

    return <>
        <strong>Stockfish 19 Lite · {t(turn)}</strong>
        <p>{t("hint")}</p>
        <div className={styles.row}>
            {t("analysis:realtimeEngine.depth")}
            {[4, 8, 12].map(value => <button key={value} disabled={!!pending} aria-pressed={value === depth}
                onClick={() => setDepth(value)}>{value}</button>)}
        </div>
        <label>
            <input type="checkbox" checked={automatic} disabled={busy}
                onChange={event => setAutomatic(event.target.checked)}/> {t("auto")}
        </label>
        {busy ? <p>{t("wait")}</p> : over ? <p>{t("done")}</p>
            : pending ? <button onClick={() => setPending(undefined)}>{t("cancel")}</button>
                : <button className={styles.primary} onClick={() => {
                    setFailed(false);
                    setPending(node);
                }}>{t("play")}</button>}
        {failed && <p role="alert">{t("analysis:realtimeEngine.error")}</p>}
    </>;
}
