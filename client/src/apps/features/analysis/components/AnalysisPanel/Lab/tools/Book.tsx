import React from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { listArchivedGames } from "@/lib/gameArchive";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { addAnalysisMove } from "@analysis/lib/addAnalysisMove";
import { buildBook } from "../book";
import type { ToolProps } from "..";
import * as styles from "../Book.module.css";

export default function Book({ node, jump }: ToolProps) {
    const { t } = useTranslation(["labBook", "common"]);
    const { data, isError, refetch, isFetching } = useQuery({
        queryKey: ["archiveBook"],
        queryFn: async () => buildBook(await listArchivedGames()),
        gcTime: 0,
        retry: false
    });
    const moves = data?.(node.state.fen) ?? [];

    return <>
        <p>{t("hint")}</p>
        {isError ? <p role="alert">{t("common:archive.accessError")}</p>
            : !isFetching && !moves.length && <p>{t("empty")}</p>}
        {moves.map(move => <button key={move.san} onClick={() => {
            jump(addAnalysisMove(node, move.san));
            useAnalysisBoardStore.getState().dispatchCurrentNodeUpdate();
        }}>
            <div className={styles.result}>
                <strong>{move.san} × {move.count}</strong>
                <span>{move.win} / {move.draw} / {move.lose} / {move.unknown}</span>
            </div>
            <div className={styles.bar}>
                <span style={{ flex: move.win }}/>
                <span style={{ flex: move.draw }}/>
                <span style={{ flex: move.lose }}/>
                <span style={{ flex: move.unknown }}/>
            </div>
        </button>)}
        <button disabled={isFetching} onClick={() => void refetch()}>
            {isFetching ? t("common:loading") : t("refresh")}
        </button>
    </>;
}
