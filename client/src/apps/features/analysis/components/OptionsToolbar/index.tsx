import React, { startTransition, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Tooltip } from "react-tooltip";
import { useShallow } from "zustand/react/shallow";
import { cloneDeep } from "lodash-es";

import { defaultAnalyzedGame } from "shared/constants/utils";
import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import useAnalysisProgressStore from "../../stores/AnalysisProgressStore";
import { useAnalysisGameStore } from "@analysis/stores/AnalysisGameStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useRealtimeEngineStore from "@analysis/stores/RealtimeEngineStore";
import Button from "@/components/common/Button";
import SettingsDialog from "../SettingsDialog";
import ShareDialog from "../ShareDialog";
import displayToast from "@/lib/toast";
import { saveArchivedGame } from "@/lib/gameArchive";
import { ArchiveRecord, makeArchiveRecord, restoreArchiveRecord } from "shared/lib/archive";
import { reviews } from "@analysis/lib/comparisonReview";
import ArchiveDialog from "../ArchiveDialog";
import AnalysisTab from "@analysis/constants/AnalysisTab";
import useAnalysisTabStore from "@analysis/stores/AnalysisTabStore";

import * as styles from "./OptionsToolbar.module.css";

import iconBack from "@assets/img/interface/back.svg";
import iconFlip from "@assets/img/interface/flip.svg";
import iconSettings from "@assets/img/interface/settings.svg";
import iconShare from "@assets/img/interface/share.svg";
import iconArchive from "@assets/img/icons/archive.png";
import iconSave from "@assets/img/interface/save.svg";

function OptionsToolbar() {
    const { t, i18n } = useTranslation(["analysis", "common"]);

    // The appearance controls use the settings namespace. Load it in the
    // background before the settings button is clicked.
    useEffect(() => {
        void i18n.loadNamespaces("settings");
    }, [i18n, i18n.language]);

    const {
        evaluationController,
        setAnalysisStatus,
        setAnalysisError
    } = useAnalysisProgressStore(
        useShallow(state => ({
            evaluationController: state.evaluationController,
            setAnalysisStatus: state.setAnalysisStatus,
            setAnalysisError: state.setAnalysisError
        }))
    );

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
    const [ archiveOpen, setArchiveOpen ] = useState(false);
    const busy = useAnalysisProgressStore(state => state.analysisStatus !== AnalysisStatus.INACTIVE);
    const archiveId = useAnalysisGameStore(state => state.archiveId);

    function back() {
        useAnalysisGameStore.getState().setArchiveId(undefined);
        useAnalysisGameStore.getState().setAnalysisSettings(undefined);

        // Abort any ongoing evaluations or analyses
        evaluationController?.abort();

        setAnalysisStatus(AnalysisStatus.INACTIVE);
        setAnalysisError();

        // Reset analysis game & evaluation bar
        const freshAnalysisGame = cloneDeep(defaultAnalyzedGame);

        setGameAnalysisOpen(false);
        setAnalysisGame(freshAnalysisGame);
        setCurrentStateTreeNode(freshAnalysisGame.stateTree);
        setDisplayedEngineLines([]);
    }

    async function saveToArchive() {
        setSaving(true);
        try {
            const id = archiveId || crypto.randomUUID();
            const record = makeArchiveRecord(analysisGame, id, reviews.get(analysisGame.stateTree),
                useAnalysisGameStore.getState().analysisSettings);
            await saveArchivedGame(record);
            if (useAnalysisGameStore.getState().analysisGame.stateTree === analysisGame.stateTree)
                useAnalysisGameStore.getState().setArchiveId(id);
            displayToast({ message: "Analysis saved locally.", theme: "success" });
        } catch {
            displayToast({ message: "Unable to save analysis. Check browser storage.", theme: "error" });
        } finally {
            setSaving(false);
        }
    }

    function openArchived(record: ArchiveRecord, restored: ReturnType<typeof restoreArchiveRecord>) {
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
        useAnalysisTabStore.getState().setActiveTab(AnalysisTab.REPORT);
        setGameAnalysisOpen(true);
        setArchiveOpen(false);
    }

    return <>
        <div className={styles.wrapper}>
            {gameAnalysisOpen && <Button
                icon={iconBack}
                iconSize={"40px"}
                className={styles.backButton}
                tooltipId={"options-toolbar-back"}
                onClick={back}
            />}

            <Tooltip
                id="options-toolbar-back"
                content={t("back", { ns: "common" })}
                delayShow={500}
            />

            <Button
                className={styles.optionButton}
                icon={iconFlip}
                iconSize={"40px"}
                tooltipId={"options-toolbar-flip"}
                onClick={() => setBoardFlipped(!boardFlipped)}
            />

            <Tooltip
                id="options-toolbar-flip"
                content={t("optionsToolbar.flipBoard")}
                delayShow={500}
            />

            <Button
                className={styles.optionButton}
                icon={iconSettings}
                iconSize={"35px"}
                tooltipId={"options-toolbar-settings"}
                onClick={() => startTransition(() => setSettingsOpen(true))}
            />

            <Tooltip
                id="options-toolbar-settings"
                content={t("settings", { ns: "common" })}
                delayShow={500}
            />

            <Button
                className={styles.optionButton}
                icon={iconShare}
                iconSize={"35px"}
                tooltipId={"options-toolbar-share"}
                onClick={() => setShareOpen(true)}
            />

            <Tooltip
                id="options-toolbar-share"
                content={t("optionsToolbar.share")}
                delayShow={500}
            />

            {gameAnalysisOpen && <Button
                className={styles.optionButton}
                icon={iconSave}
                iconSize={"35px"}
                tooltipId={"options-toolbar-save"}
                disabled={saving || busy}
                onClick={saveToArchive}
            />}

            <Button className={styles.optionButton} icon={iconArchive} iconSize="30px"
                tooltipId="options-toolbar-archive" disabled={busy || saving} onClick={() => setArchiveOpen(true)}/>
            <Tooltip id="options-toolbar-archive" content="Saved analyses" delayShow={500}/>
            <Tooltip
                id="options-toolbar-save"
                content={t("optionsToolbar.save")}
                delayShow={500}
            />
        </div>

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