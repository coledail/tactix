import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import useSettingsStore from "@/stores/SettingsStore";
import EngineVersion from "shared/constants/EngineVersion";
import { addChildMove, getNodeParentChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";
import Engine from "@analysis/lib/engine";
import { addAnalysisMove } from "@analysis/lib/addAnalysisMove";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import useAnalysisTabStore from "@analysis/stores/AnalysisTabStore";
import { sparPosition } from "../spar";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

export default function Spar(props: ToolProps) {
    return <Session key={props.node.id} {...props}/>;
}

function Session({ root, node: start, jump }: ToolProps) {
    // Copy the starting node only. Its ancestors supply repetition history,
    // while its private children keep practice moves out of the saved tree.
    const [base] = useState<StateTreeNode>(() => ({ ...start, children: [] }));
    const [node, setNode] = useState(base);
    const path = getNodeParentChain(node).reverse().slice(getNodeParentChain(start).length);
    const flip = useAnalysisBoardStore(state => state.setBoardFlipped);
    const flipped = useAnalysisBoardStore(state => state.boardFlipped);
    const { t } = useTranslation("analysis");
    const busy = useAnalysisProgressStore(state => state.analysisStatus !== AnalysisStatus.INACTIVE);
    const [pending, setPending] = useState<StateTreeNode>();
    const [automatic, setAutomatic] = useState(false);
    const { depth, timeLimitEnabled, timeLimit } = useSettingsStore(state => state.settings.analysis.engine);
    const limitMs = timeLimitEnabled ? Math.round(timeLimit * 1000) : undefined;
    const [showTip, setShowTip] = useState(false);
    const [failed, setFailed] = useState(false);
    const { moves, turn, over } = useMemo(() => sparPosition(node), [node]);

    function play(san: string) {
        const next = addChildMove(node, san);
        setNode(next);
        return next;
    }

    useLayoutEffect(() => {
        useAnalysisBoardStore.setState({
            practiceNode: node,
            practiceMove: move => {
                if (pending || over || busy) return false;
                setFailed(false);
                const next = play(move.san);
                if (automatic) setPending(next);
                return true;
            }
        });
        return () => useAnalysisBoardStore.setState({ practiceMove: undefined, practiceNode: undefined });
    }, [automatic, pending, node, busy, over]);

    useEffect(() => {
        if (!pending) return;
        if (pending !== node || busy || over) {
            setPending(undefined);
            return;
        }

        const timer = window.setTimeout(() => setShowTip(true), 3000);
        let cancelled = false;
        let engine: Engine | undefined;
        async function reply() {
            try {
                engine = new Engine(EngineVersion.STOCKFISH_19_LITE);
                engine.setPosition(root.state.fen, node.state.fen, moves);
                const lines = await engine.evaluate({ depth, timeLimit: limitMs });
                if (cancelled || useAnalysisBoardStore.getState().currentStateTreeNode !== start) return;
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
            window.clearTimeout(timer);
            setShowTip(false);
            cancelled = true;
            engine?.terminate();
        };
    }, [pending, node, root, busy, depth, over, moves, start, limitMs]);

    return <>
        <strong>Stockfish 19 Lite | {t("labSpar." + turn)}</strong>
        <p>{t("analysis:reviewTools.temporary")}</p>
        <div className={styles.moves}>{path.map(item => item.state.move?.san).join(" ")}</div>
        <div className={styles.row}>
            <button disabled={!path.length} onClick={() => setNode(node.parent!)}>{t("analysis:reviewTools.undo")}</button>
            <button disabled={!path.length} onClick={() => setNode(base)}>{t("analysis:reviewTools.restart")}</button>
            <button disabled={busy || over || !!pending} onClick={() => {
                flip(!flipped);
                setAutomatic(true);
                setPending(node);
            }}>{t("analysis:reviewTools.switch")}</button>
            <button disabled={!path.length || !!pending} onClick={() => {
                const last = path.reduce((parent, item) => addAnalysisMove(parent, item.state.move!.san), start);
                useAnalysisBoardStore.getState().dispatchCurrentNodeUpdate();
                jump(last);
                useAnalysisTabStore.setState({ tool: undefined });
            }}>{t("labLine.add")}</button>
        </div>
        {pending && showTip && <p role="status">{t("labSpar.tip")}</p>}
        <label>
            <input type="checkbox" checked={automatic} disabled={busy}
                onChange={event => setAutomatic(event.target.checked)}/> {t("labSpar.auto")}
        </label>
        {busy ? <p>{t("labSpar.wait")}</p> : over ? <p>{t("labSpar.done")}</p>
            : pending ? <button onClick={() => setPending(undefined)}>{t("labSpar.cancel")}</button>
                : <button className={styles.primary} onClick={() => {
                    setFailed(false);
                    setPending(node);
                }}>{t("labSpar.play")}</button>}
        {failed && <p role="alert">{t("analysis:realtimeEngine.error")}</p>}
    </>;
}
