import React, { useEffect, useRef, useState } from "react";
import { Chessground } from "@lichess-org/chessground";
import type { Api } from "@lichess-org/chessground/api";
import type { Role } from "@lichess-org/chessground/types";
import useSettingsStore from "@/stores/SettingsStore";
import { usePieceTheme } from "@/lib/pieceThemes";
import * as ground from "@analysis/components/Board/Ground.module.css";
import { SQUARES } from "chess.js";
import { useTranslation } from "react-i18next";
import Button from "@/components/common/Button";
import { compose, possibleRights, setup } from "./position";
import * as styles from "./Editor.module.css";

const roles: Record<string, Role> = {
    k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn"
};

function sprite(symbol: string) {
    if (symbol === ".") return null;
    const side = symbol === symbol.toLowerCase() ? "black" : "white";
    return React.createElement("piece", { className: roles[symbol.toLowerCase()] + " " + side });
}

export default function FenEditor({ initial, close }: { initial: string; close: (fen?: string) => void }) {
    const { t } = useTranslation("analysis", { keyPrefix: "editor" });
    const { t: color } = useTranslation("analysis", { keyPrefix: "accuraciesCard" });
    const { t: tr } = useTranslation("analysis");
    const ref = useRef<HTMLDialogElement>(null);
    const [draft, setDraft] = useState(() => setup(initial));
    const [brush, setBrush] = useState("");
    const element = useRef<HTMLDivElement>(null);
    const api = useRef<Api>();
    const theme = useSettingsStore(state => state.settings.themes);
    const { resolvedTheme } = usePieceTheme(theme.piece);
    const fen = compose(draft);
    const allowed = possibleRights(draft.cells);

    function update(cells: string[]) {
        setDraft(previous => ({
            ...previous, cells, ep: "-", half: "0",
            rights: [...previous.rights].filter(key => possibleRights(cells).includes(key)).join("")
        }));
    }

    useEffect(() => {
        ref.current?.showModal();
        const board = Chessground(element.current!, {
            autoCastle: false, movable: { free: true, color: "both" },
            premovable: { enabled: false }, draggable: { deleteOnDropOff: true },
            drawable: { enabled: false }, highlight: { lastMove: false },
            events: { change() {
                if (api.current !== board) return;
                update(board.getFen().replaceAll("/", "").replace(/\d/g, n => ".".repeat(+n)).split(""));
            } }
        });
        api.current = board;
        return () => {
            api.current = undefined;
            board.destroy();
        };
    }, []);

    useEffect(() => {
        const fen = draft.cells.join("").match(/.{8}/g)!.join("/").replace(/\.+/g, dots => String(dots.length));
        api.current!.set({ fen, movable: { color: brush ? undefined : "both" },
            draggable: { enabled: !brush }, selectable: { enabled: !brush } });
    }, [draft.cells, brush]);

    function paint(event: React.MouseEvent) {
        if (!brush) return;
        const square = api.current?.getKeyAtDomPos([event.clientX, event.clientY]);
        if (!square || square === "a0") return;
        const index = SQUARES.indexOf(square);
        const cells = [...draft.cells];
        if (cells[index] === brush) cells[index] = ".";
        else {
            if (brush.toLowerCase() === "k" && cells.includes(brush)) cells[cells.indexOf(brush)] = ".";
            cells[index] = brush;
        }
        update(cells);
    }

    function drag(symbol: string, event: React.MouseEvent | React.TouchEvent) {
        if (symbol.toLowerCase() === "k" && draft.cells.includes(symbol)) return;
        const board = api.current!;
        board.set({ draggable: { enabled: true } });
        board.dragNewPiece({ role: roles[symbol.toLowerCase()],
            color: symbol === symbol.toUpperCase() ? "white" : "black" }, event.nativeEvent, true);
    }

    return <dialog className={styles.editor} ref={ref} aria-label={t("title")} onCancel={() => close()}>
        <div className={styles.row}>
            <strong>{t("title")}</strong>
            <Button onClick={() => close()}>{t("cancel")}</Button>
        </div>
        <div className={styles.layout}>
            <div className={ground.surface} data-pieces={resolvedTheme} style={{
                "--light": theme.board.lightSquareColour, "--dark": theme.board.darkSquareColour
            } as React.CSSProperties}>
                <div className={ground.board} ref={element} onClick={paint}/>
            </div>
            <div className={styles.controls}>
                <div className={"cg-wrap " + styles.palette + " " + ground.surface} data-pieces={resolvedTheme}>
                    {[..."KQRBNPkqrbnp"].map(piece => <button key={piece}
                        aria-pressed={brush === piece} aria-label={color(piece === piece.toUpperCase() ? "white" : "black") + " " + piece.toUpperCase()}
                        onMouseDown={event => drag(piece, event)}
                        onTouchStart={event => drag(piece, event)}
                        onClick={() => setBrush(brush === piece ? "" : piece)}>
                        {sprite(piece)}
                    </button>)}
                </div>
                <div className={styles.row}>
                    <Button pressed={!brush} onClick={() => setBrush("")}>{tr("reviewTools.move")}</Button>
                    <Button pressed={brush === "."} onClick={() => setBrush(".")}>{t("erase")}</Button>
                    <Button onClick={() => setDraft({ ...setup(), cells: Array(64).fill("."), rights: "" })}>
                        {t("clear")}
                    </Button>
                    <Button onClick={() => setDraft(setup())}>{t("start")}</Button>
                </div>
                <div className={styles.row}>
                    {["w", "b"].map(side => <Button key={side} pressed={draft.side === side}
                        onClick={() => setDraft({ ...draft, side, ep: "-" })}>{t(side)}</Button>)}
                </div>
                {allowed && <div className={styles.row}>
                    {t("castle")}
                    {[...allowed].map(key => <label key={key}>
                        <input type="checkbox" checked={draft.rights.includes(key)}
                            onChange={event => setDraft({
                                ...draft,
                                rights: event.target.checked ? draft.rights + key : draft.rights.replace(key, "")
                            })}/>{key}
                    </label>)}
                </div>}
                {!fen && <p role="status">{t("invalid")}</p>}
                <Button className={styles.apply} disabled={!fen} onClick={() => close(fen)}>{t("apply")}</Button>
            </div>
        </div>
    </dialog>;
}
