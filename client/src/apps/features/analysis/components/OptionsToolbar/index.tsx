import React, { useEffect, useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import useAnalysisProgressStore from "../../stores/AnalysisProgressStore";
import { useAnalysisGameStore } from "@analysis/stores/AnalysisGameStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useRealtimeEngineStore from "@analysis/stores/RealtimeEngineStore";
import Button from "@/components/common/Button";
import useEvaluateGame from "@analysis/hooks/useEvaluateGame";
import SettingsDialog from "../SettingsDialog";
import ShareDialog from "../ShareDialog";
import { saveArchivedGame } from "@/lib/gameArchive";
import { ArchiveRecord, makeArchiveRecord, restoreArchiveRecord } from "shared/lib/archive";
import { reviews } from "@analysis/lib/comparisonReview";
import ArchiveDialog from "../ArchiveDialog";
import AnalysisTab from "@analysis/constants/AnalysisTab";
import useAnalysisTabStore from "@analysis/stores/AnalysisTabStore";
import { deferAnalysisWhileDialogOpen } from "@analysis/lib/analysisResponsiveness";
import returnToGameSelection from "@analysis/lib/returnToGameSelection";

import * as styles from "./OptionsToolbar.module.css";

import iconBack from "@assets/img/interface/back.svg";
import iconFlip from "@assets/img/interface/flip.svg";
import iconSettings from "@assets/img/interface/settings.svg";
import iconShare from "@assets/img/interface/share.svg";
import iconArchive from "@assets/img/icons/archive.svg";
import iconCheck from "@assets/img/interface/check.svg";
import iconSave from "@assets/img/interface/save.svg";

function OptionsToolbar() {
    const { t, i18n } = useTranslation(["analysis", "common"]);

    // The appearance controls use the settings namespace. Load it in the
    // background before the settings button is clicked.
    useEffect(() => {
        void i18n.loadNamespaces("settings");
    }, [i18n, i18n.language]);

    const {
        analysisGame,
        setAnalysisGame,
        gameAnalysisOpen,
        setGameAnalysisOpen
    } = useAnalysisGameStore();

    const {
        currentStateTreeNode,
        setCurrentStateTreeNode,
        boardFlipped,
        setBoardFlipped
    } = useAnalysisBoardStore();

    const setDisplayedEngineLines = useRealtimeEngineStore(
        state => state.setDisplayedEngineLines
    );

    const [ settingsOpen, setSettingsOpen ] = useState(false);
    const [ shareOpen, setShareOpen ] = useState(false);

    const [ saving, setSaving ] = useState(false);
    const [ saveResult, setSaveResult ] = useState<"saved" | "failed">();

    useEffect(() => {
        setSaveResult(undefined);
    }, [analysisGame.stateTree]);

    useEffect(() => {
        if (saveResult != "saved") return;
        const timer = setTimeout(() => setSaveResult(undefined), 2000);
        return () => clearTimeout(timer);
    }, [saveResult]);

    const [ archiveOpen, setArchiveOpen ] = useState(false);
    const [suggestExamples, setSuggestExamples] = useState(() => {
        try {
            return !localStorage.getItem("tactix_examples_seen") && !location.hash;
        } catch {
            return false;
        }
    });
    function dismissExamples() {
        setSuggestExamples(false);
        try {
            localStorage.setItem("tactix_examples_seen", "1");
        } catch { /* The current session can still dismiss the prompt. */ }
    }
    useEffect(() => {
        if (suggestExamples && (gameAnalysisOpen || archiveOpen)) dismissExamples();
    }, [gameAnalysisOpen, archiveOpen, suggestExamples]);
    const busy = useAnalysisProgressStore(state => state.analysisStatus !== AnalysisStatus.INACTIVE);
    const archiveId = useAnalysisGameStore(state => state.archiveId);

    const dialogOpen = settingsOpen || shareOpen || archiveOpen;
    useLayoutEffect(() => {
        if (dialogOpen) return deferAnalysisWhileDialogOpen();
    }, [dialogOpen]);

    async function saveToArchive() {
        setSaveResult(undefined);
        setSaving(true);
        try {
            const id = archiveId || crypto.randomUUID();
            const record = makeArchiveRecord(analysisGame, id, reviews.get(analysisGame.stateTree),
                useAnalysisGameStore.getState().analysisSettings);
            await saveArchivedGame(record);
            if (useAnalysisGameStore.getState().analysisGame.stateTree === analysisGame.stateTree) {
                useAnalysisGameStore.getState().setArchiveId(id);
                setSaveResult("saved");
            }
        } catch {
            if (useAnalysisGameStore.getState().analysisGame.stateTree === analysisGame.stateTree) {
                setSaveResult("failed");
            }
        } finally {
            setSaving(false);
        }
    }

    const evaluateGame = useEvaluateGame();
    async function openArchived(record: ArchiveRecord, restored: ReturnType<typeof restoreArchiveRecord>) {
        const progress = useAnalysisProgressStore.getState();
        progress.evaluationController?.abort();
        progress.setEvaluationController(undefined);
        progress.setAnalysisStatus(AnalysisStatus.INACTIVE);
        progress.setAnalysisError();
        progress.setRealtimeClassifyError();
        if (restored.review) reviews.set(restored.game.stateTree, restored.review);
        setAnalysisGame(restored.game);
        useAnalysisGameStore.getState().setArchiveId(record.id);
        useAnalysisGameStore.getState().setAnalysisSettings(record.analysisSettings);
        setCurrentStateTreeNode(restored.game.stateTree);
        setDisplayedEngineLines(restored.game.stateTree.state.engineLines);
        useAnalysisTabStore.setState({ activeTab: AnalysisTab.REPORT, tool: undefined });
        setGameAnalysisOpen(true);
        setArchiveOpen(false);
        if (record.example) progress.setEvaluationController(await evaluateGame(restored.game));
    }

    return <>
        <div className={styles.wrapper}>
            {gameAnalysisOpen && <Button
                icon={iconBack}
                iconSize="26px"
                className={styles.backButton}
                tooltipId="analysis-controls"
                tooltipContent={t("back", { ns: "common" })}
                onClick={returnToGameSelection}
            />}

            <Button
                className={styles.optionButton}
                icon={iconFlip}
                iconSize="26px"
                tooltipId="analysis-controls"
                tooltipContent={t("optionsToolbar.flipBoard")}
                onClick={() => setBoardFlipped(!boardFlipped)}
            />

            <Button
                className={styles.optionButton}
                icon={iconSettings}
                iconSize="26px"
                tooltipId="analysis-controls"
                tooltipContent={t("settings", { ns: "common" })}
                onClick={() => setSettingsOpen(true)}
            />

            <Button
                className={styles.optionButton}
                icon={iconShare}
                iconSize="26px"
                tooltipId="analysis-controls"
                tooltipContent={t("optionsToolbar.share")}
                onClick={() => setShareOpen(true)}
            />

            <Button className={styles.optionButton} icon={iconArchive} iconSize="26px"
                tooltipId="analysis-controls" tooltipContent={t("archive.title", { ns: "common" })}
                disabled={busy || saving} onClick={() => setArchiveOpen(true)}/>

            {suggestExamples && !gameAnalysisOpen && <div className={styles.examples}>
                <button disabled={busy} onClick={() => setArchiveOpen(true)}>
                    <span className={styles.examplesArrow} aria-hidden="true"/> {t("reviewTools.examples")}
                </button>
                <button aria-label={t("jump.close")} onClick={dismissExamples}>×</button>
            </div>}

            {gameAnalysisOpen && <Button
                className={styles.optionButton}
                icon={saveResult == "saved" ? iconCheck : iconSave}
                iconSize="26px"
                tooltipId="analysis-controls"
                tooltipContent={saveResult == "saved" ? t("optionsToolbar.saved") : t("optionsToolbar.save")}
                disabled={saving || busy}
                onClick={saveToArchive}
            />}
        </div>

        {saveResult == "failed" && <div role="alert" className={styles.saveError}>
            {t("optionsToolbar.saveError")}
        </div>}

        {archiveOpen && <ArchiveDialog onClose={() => setArchiveOpen(false)} onOpen={openArchived}
            onDelete={id => {
                if (id === useAnalysisGameStore.getState().archiveId)
                    useAnalysisGameStore.getState().setArchiveId(undefined);
            }}/>}
        {settingsOpen && <SettingsDialog
            onClose={() => setSettingsOpen(false)}
        />}

        {shareOpen && <ShareDialog
            game={analysisGame}
            currentNode={currentStateTreeNode}
            onClose={() => setShareOpen(false)}
        />}
    </>;
}

export default OptionsToolbar;
