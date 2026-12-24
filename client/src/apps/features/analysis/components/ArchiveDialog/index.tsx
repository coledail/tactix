import React, { useEffect, useState } from "react";
import { ArchiveRecord, restoreArchiveRecord } from "shared/lib/archive";
import { getGameAccuracy } from "shared/lib/reporter/accuracy";
import { deserializeNode, getNodeChain } from "shared/types/game/position/StateTreeNode";
import Dialog from "@/components/common/Dialog";
import Button from "@/components/common/Button";
import GameListing from "@/components/chess/GameListing";
import { deleteArchivedGame, exportArchivedGame, importArchivedGame, listArchivedGames } from "@/lib/gameArchive";
import * as styles from "./ArchiveDialog.module.css";

function ArchiveDialog({ onClose, onOpen, onDelete }: {
    onClose: () => void;
    onOpen: (record: ArchiveRecord, restored: ReturnType<typeof restoreArchiveRecord>) => void;
    onDelete: (id: string) => void;
}) {
    const [records, setRecords] = useState<ArchiveRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    async function refresh() {
        setLoading(true);
        try { setRecords(await listArchivedGames()); }
        catch { setError("Cannot access local archive. Check browser storage permissions."); }
        finally { setLoading(false); }
    }
    useEffect(() => { void refresh(); }, []);
    async function importFile(file: File) {
        setError("");
        try { await importArchivedGame(file); await refresh(); }
        catch { setError("Could not import this file. Choose a valid Tactix analysis JSON file."); }
    }
    async function remove(record: ArchiveRecord) {
        if (!window.confirm("Delete this saved analysis from this device?")) return;
        try { await deleteArchivedGame(record.id); onDelete(record.id); await refresh(); }
        catch { setError("Could not delete the analysis."); }
    }
    return <Dialog className={styles.dialog} onClose={onClose}>
        <h2>Saved analyses</h2>
        <p>Stored in this browser. Export a JSON backup before clearing site data.</p>
        <label className={styles.import}>Import analysis
            <input type="file" accept=".json,application/json" onChange={event => {
                const file = event.target.files?.[0];
                if (file) void importFile(file);
                event.target.value = "";
            }}/>
        </label>
        {error && <p role="alert">{error}</p>}
        {loading ? <p>Loading...</p> : !records.length ? <p>No saved analyses yet.</p> :
            <div className={styles.list}>{records.map(record => {
                const tree = deserializeNode(record.game.stateTree);
                const accuracy = getGameAccuracy(tree);
                return <div key={record.id} className={styles.record}>
                    <GameListing game={record.game} onClick={() => onOpen(record, restoreArchiveRecord(record))}/>
                    <span className={styles.meta}>{new Date(record.savedAt).toLocaleString()} · {getNodeChain(tree).length - 1} plies
                        {Number.isFinite(accuracy.white) && Number.isFinite(accuracy.black)
                            ? " · Accuracy " + accuracy.white.toFixed(1) + "% / " + accuracy.black.toFixed(1) + "%" : ""}</span>
                    <div className={styles.actions}>
                        <Button onClick={() => onOpen(record, restoreArchiveRecord(record))}>Open</Button>
                        <Button onClick={() => exportArchivedGame(record)}>Export JSON</Button>
                        <Button onClick={() => void remove(record)}>Delete</Button>
                    </div>
                </div>;
            })}</div>}
    </Dialog>;
}
export default ArchiveDialog;
