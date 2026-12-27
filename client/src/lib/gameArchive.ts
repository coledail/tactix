import { opera, saavedra } from "@/components/chess/GameSelector/examples";
import parseStateTree from "shared/lib/stateTree/parse";
import parsePgn from "./games/pgn";
import { ArchiveRecord, makeArchiveRecord, parseArchiveRecord } from "shared/lib/archive";

const dbName = "tactix-archive";
const storeName = "analyses";

async function openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(dbName, 2);
        // Seed once during the schema upgrade. Deleting either example is permanent.
        request.onupgradeneeded = event => {
            const store = event.oldVersion === 0
                ? request.result.createObjectStore(storeName, { keyPath: "id" })
                : request.transaction!.objectStore(storeName);
            for (const pgn of [opera, saavedra]) {
                const game = parsePgn(pgn);
                const record = makeArchiveRecord({ ...game, stateTree: parseStateTree(game) }, crypto.randomUUID());
                store.add({ ...record, example: true });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error("Close other Tactix tabs and retry."));
    });
}

async function transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await openDatabase();
    try {
        return await new Promise<T>((resolve, reject) => {
            const tx = db.transaction(storeName, mode);
            const request = action(tx.objectStore(storeName));
            tx.oncomplete = () => resolve(request.result);
            tx.onerror = () => reject(tx.error || request.error);
            tx.onabort = () => reject(tx.error || new Error("Archive operation aborted."));
        });
    } finally {
        db.close();
    }
}

export async function listArchivedGames(): Promise<ArchiveRecord[]> {
    const records = await transaction("readonly", store => store.getAll());
    return records.sort((a: ArchiveRecord, b: ArchiveRecord) => Number(!!a.example) - Number(!!b.example) || b.savedAt.localeCompare(a.savedAt));
}

export async function saveArchivedGame(record: ArchiveRecord) {
    await transaction("readwrite", store => store.put(record));
}

export async function deleteArchivedGame(id: string) {
    await transaction("readwrite", store => store.delete(id));
}

export async function importArchivedGame(file: File) {
    const record = parseArchiveRecord(JSON.parse(await file.text()));
    // Import as a separate copy; never overwrite a local record silently.
    record.id = crypto.randomUUID();
    delete record.example;
    await saveArchivedGame(record);
    return record;
}

export function exportArchivedGame(record: ArchiveRecord) {
    const blob = new Blob([JSON.stringify(record, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tactix-analysis-" + record.savedAt.slice(0, 10) + "-" + record.id.slice(0, 8) + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
