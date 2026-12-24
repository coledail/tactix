import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Tooltip } from "react-tooltip";
import { useTranslation } from "react-i18next";
import { ArchiveRecord, restoreArchiveRecord } from "shared/lib/archive";
import { getGameAccuracy } from "shared/lib/reporter/accuracy";
import { deserializeNode, getNodeChain } from "shared/types/game/position/StateTreeNode";
import Dialog from "@/components/common/Dialog";
import Button from "@/components/common/Button";
import GameListing from "@/components/chess/GameListing";
import useCopy from "@/hooks/useCopy";
import { deleteArchivedGame, exportArchivedGame, importArchivedGame, listArchivedGames } from "@/lib/gameArchive";
import * as styles from "./ArchiveDialog.module.css";

import iconDownload from "@assets/img/interface/download.svg";
import iconDelete from "@assets/img/interface/delete.svg";
import iconUpload from "@assets/img/interface/upload.svg";

function ArchiveCopyButton({ pgn, onCopy }: { pgn: string; onCopy: () => void }) {
    const { t } = useTranslation("common");
    const clipboard = useCopy(pgn, t("shareGame.copyPGN"));
    return <Button className={styles.action} icon={clipboard.icon}
        tooltipId="archive-actions" tooltipContent={clipboard.label}
        onClick={() => {
            onCopy();
            void clipboard.copy();
        }}/>;
}

function ArchiveDialog({ onClose, onOpen, onDelete }: {
    onClose: () => void;
    onOpen: (record: ArchiveRecord, restored: ReturnType<typeof restoreArchiveRecord>) => void;
    onDelete: (id: string) => void;
}) {
    const [records, setRecords] = useState<ArchiveRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [armedDeleteId, setArmedDeleteId] = useState<string>();
    const [deletingId, setDeletingId] = useState<string>();
    const importInput = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!armedDeleteId) return;
        const timer = setTimeout(() => setArmedDeleteId(undefined), 2000);
        return () => clearTimeout(timer);
    }, [armedDeleteId]);

    async function refresh() {
        setLoading(true);
        try {
            setRecords(await listArchivedGames());
        } catch {
            setError("Cannot access local archive. Check browser storage permissions.");
        } finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void refresh();
    }, []);
    async function importFile(file: File) {
        setError("");
        try {
            await importArchivedGame(file);
            await refresh();
        } catch {
            setError("Could not import this file. Choose a valid Tactix analysis JSON file.");
        }
    }
    async function remove(record: ArchiveRecord) {
        if (deletingId) return;
        if (armedDeleteId !== record.id) {
            setArmedDeleteId(record.id);
            return;
        }

        setArmedDeleteId(undefined);
        setDeletingId(record.id);
        setError("");
        try {
            await deleteArchivedGame(record.id);
            setRecords(previous => previous.filter(item => item.id !== record.id));
            onDelete(record.id);
        } catch {
            setError("Could not delete the analysis.");
        } finally {
            setDeletingId(undefined);
        }
    }
    return <Dialog className={styles.dialog} onClose={onClose}>
        <h2>Archive</h2>
        <div className={styles.content}>
            <div className={styles.toolbar}>
                <Button icon={iconUpload} iconSize="20px" className={styles.import}
                    onClick={() => {
                        setArmedDeleteId(undefined);
                        importInput.current?.click();
                    }}>Import Analysis</Button>
                <input ref={importInput} type="file" accept=".json,application/json" hidden onChange={event => {
                    const file = event.target.files?.[0];
                    if (file) void importFile(file);
                    event.target.value = "";
                }}/>
            </div>
            {createPortal(<Tooltip
                id="archive-actions"
                positionStrategy="fixed"
                place="top"
                delayShow={100}
                opacity={1}
                style={{ zIndex: 1100 }}
            />, document.body)}
            {error && <p role="alert">{error}</p>}
            {loading ? <p>Loading...</p> : !records.length ? <p>No saved analyses yet.</p> :
                <div className={styles.list}>{records.map(record => {
                    const tree = deserializeNode(record.game.stateTree);
                    const accuracy = getGameAccuracy(tree);
                    const savedAt = new Date(record.savedAt);
                    const metadata = [
                        savedAt.toLocaleDateString(),
                        savedAt.toLocaleTimeString(),
                        `${getNodeChain(tree).length - 1} plies`
                    ];
                    if (Number.isFinite(accuracy.white) && Number.isFinite(accuracy.black)) {
                        metadata.push(`Accuracy ${accuracy.white.toFixed(1)}% / ${accuracy.black.toFixed(1)}%`);
                    }
                    return <div key={record.id} className={styles.record}>
                        <GameListing compact action="open" className={styles.game} game={record.game}
                            onClick={() => onOpen(record, restoreArchiveRecord(record))}/>
                        <div className={styles.meta}>{metadata.join(" | ")}</div>
                        <div className={styles.actions}>
                            {record.game.pgn && <ArchiveCopyButton pgn={record.game.pgn}
                                onCopy={() => setArmedDeleteId(undefined)}/>}
                            <Button className={styles.action} icon={iconDownload}
                                tooltipId="archive-actions" tooltipContent="Export Analysis"
                                onClick={() => {
                                    setArmedDeleteId(undefined);
                                    exportArchivedGame(record);
                                }}/>
                            <Button className={styles.action} icon={iconDelete}
                                tooltipId="archive-actions"
                                tooltipContent={armedDeleteId === record.id ? "Click again to delete" : "Double-click to delete"}
                                pressed={armedDeleteId === record.id}
                                disabled={deletingId !== undefined}
                                onClick={() => void remove(record)}/>
                        </div>
                    </div>;
                })}</div>}
        </div>
    </Dialog>;
}
export default ArchiveDialog;
