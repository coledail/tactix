import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Tooltip from "@/components/common/Tooltip";
import { useTranslation } from "react-i18next";
import { ArchiveRecord, restoreArchiveRecord } from "shared/lib/archive";
import { getGameAccuracy } from "shared/lib/reporter/accuracy";
import { getNodeChain } from "shared/types/game/position/StateTreeNode";
import Dialog from "@/components/common/Dialog";
import Button from "@/components/common/Button";
import GameListing from "@/components/chess/GameListing";
import useCopy from "@/hooks/useCopy";
import { deleteArchivedGame, exportArchivedGame, importArchivedGame, listArchivedGames } from "@/lib/gameArchive";
import downloadPGN from "@/lib/downloadPGN";
import { exportCollection } from "./archivePgn";
import { archiveQuery, archiveSearchText } from "./search";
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
    const { t, i18n } = useTranslation("common");
    const [records, setRecords] = useState<ArchiveRecord[]>([]);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [failed, setFailed] = useState<string[]>([]);
    const [armedDeleteId, setArmedDeleteId] = useState<string>();
    const [deletingId, setDeletingId] = useState<string>();
    const importInput = useRef<HTMLInputElement>(null);

    // List metadata needs only the serialized mainline. Restore parent links when opening.
    const summaries = useMemo(() => {
        const dates = new Intl.DateTimeFormat(i18n.resolvedLanguage);
        const times = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
            hour: "numeric", minute: "numeric", second: "numeric"
        });
        const percent = new Intl.NumberFormat(i18n.resolvedLanguage, {
            style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1
        });
        return records.map(record => {
            const tree = record.game.stateTree;
            const accuracy = getGameAccuracy(tree);
            const savedAt = new Date(record.savedAt);
            const metadata = [
                ...(record.example ? [t("analysis:reviewTools.example"), record.game.pgn.match(/\[Event "([^"]+)"/)?.[1]] : [dates.format(savedAt), times.format(savedAt)]),
                t("archive.plies", { count: getNodeChain(tree).length - 1 })
            ];
            if (Number.isFinite(accuracy.white) && Number.isFinite(accuracy.black)) {
                metadata.push(t("archive.accuracy", {
                    white: percent.format(accuracy.white / 100),
                    black: percent.format(accuracy.black / 100)
                }));
            }
            return { record, search: archiveSearchText(record.game), metadata: metadata.join(" | ") };
        });
    }, [records, i18n.resolvedLanguage, t]);
    const search = archiveQuery(query);
    const matches = summaries.filter(summary => summary.search.includes(search));

    useEffect(() => {
        if (!armedDeleteId) return;
        const timer = setTimeout(() => setArmedDeleteId(undefined), 2000);
        return () => clearTimeout(timer);
    }, [armedDeleteId]);

    function downloadMatches() {
        setArmedDeleteId(undefined);
        setError("");
        const { games, failed } = exportCollection(matches.map(({ record }) => record));
        setFailed(failed);
        if (!games.length) return;
        if (failed.length && !window.confirm(t("analysis:reviewTools.partial", {
            count: games.length, names: failed.join(", ")
        }))) return;
        try {
            downloadPGN(games.join("\n\n"));
        } catch {
            setError("analysis:reviewTools.downloadError");
        }
    }

    async function refresh() {
        setLoading(true);
        try {
            setRecords(await listArchivedGames());
        } catch {
            setError("archive.accessError");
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
            setError("archive.importError");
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
            setError("archive.deleteError");
        } finally {
            setDeletingId(undefined);
        }
    }
    return <Dialog className={styles.dialog} onClose={onClose}>
        <h2>{t("archive.title")}</h2>
        <div className={styles.content}>
            <div className={styles.toolbar}>
                {!!records.length && <input type="search" className={styles.search}
                    aria-label={t("archive.search")} placeholder={t("archive.search")} value={query}
                    onChange={event => {
                        setArmedDeleteId(undefined);
                        setFailed([]);
                        setQuery(event.target.value);
                    }}/>}
                {matches.length > 0 && <Button icon={iconDownload} className={styles.import}
                    onClick={downloadMatches}>
                    {t("shareGame.downloadPGN")} ({matches.length})
                </Button>}
                <Button icon={iconUpload} iconSize="20px" className={styles.import}
                    onClick={() => {
                        setArmedDeleteId(undefined);
                        importInput.current?.click();
                    }}>{t("archive.import")}</Button>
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
            {!!failed.length && <p role="alert">{t("analysis:reviewTools.failed")} {failed.join(", ")}</p>}
            {error && <p role="alert">{t(error)}</p>}
            {!loading && !!records.length && !matches.length && <p role="status">{t("archive.noMatches")}</p>}
            {loading ? <p>{t("loading")}</p> : !records.length ? <p>{t("archive.empty")}</p> :
                <div className={styles.list}>{matches.map(({ record, metadata }) =>
                    <div key={record.id} className={styles.record}>
                        <GameListing action="open" className={styles.game} game={record.game}
                            onClick={() => onOpen(record, restoreArchiveRecord(record))}/>
                        <div className={styles.meta}>{metadata}</div>
                        <div className={styles.actions}>
                            {record.game.pgn && <ArchiveCopyButton pgn={record.game.pgn}
                                onCopy={() => setArmedDeleteId(undefined)}/>}
                            <Button className={styles.action} icon={iconDownload}
                                tooltipId="archive-actions" tooltipContent={t("archive.export")}
                                onClick={() => {
                                    setArmedDeleteId(undefined);
                                    exportArchivedGame(record);
                                }}/>
                            <Button className={styles.action} icon={iconDelete}
                                tooltipId="archive-actions"
                                tooltipContent={armedDeleteId === record.id ? t("archive.confirmDelete") : t("archive.delete")}
                                pressed={armedDeleteId === record.id}
                                disabled={deletingId !== undefined}
                                onClick={() => void remove(record)}/>
                        </div>
                    </div>
                )}</div>}
        </div>
    </Dialog>;
}
export default ArchiveDialog;
