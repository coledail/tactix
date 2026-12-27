import React, { useEffect, useRef, useState } from "react";
import { SQUARES } from "chess.js";
import { useTranslation } from "react-i18next";
import Button from "@/components/common/Button";
import { compose, possibleRights, setup } from "./position";
import * as styles from "./Editor.module.css";

const roles: Record<string, string> = {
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
    const ref = useRef<HTMLDialogElement>(null);
    const [draft, setDraft] = useState(() => setup(initial));
    const [brush, setBrush] = useState(".");
    const fen = compose(draft);
    const allowed = possibleRights(draft.cells);

    useEffect(() => {
        ref.current?.showModal();
    }, []);

    function paint(index: number) {
        const cells = [...draft.cells];
        if (cells[index] === brush) cells[index] = ".";
        else {
            if (brush.toLowerCase() === "k" && cells.includes(brush)) cells[cells.indexOf(brush)] = ".";
            cells[index] = brush;
        }
        const rights = [...draft.rights].filter(key => possibleRights(cells).includes(key)).join("");
        setDraft({ ...draft, cells, rights, ep: "-", half: "0" });
    }

    return <dialog className={styles.editor} ref={ref} aria-label={t("title")} onCancel={() => close()}>
        <div className={styles.row}>
            <strong>{t("title")}</strong>
            <Button onClick={() => close()}>{t("cancel")}</Button>
        </div>
        <div className={"cg-wrap " + styles.board}>
            {draft.cells.map((piece, index) => <button key={index}
                aria-label={SQUARES[index] + " " + piece} onClick={() => paint(index)}>
                {sprite(piece)}
            </button>)}
        </div>
        <div className={"cg-wrap " + styles.palette}>
            {[..."KQRBNPkqrbnp"].map(piece => <button key={piece}
                aria-pressed={brush === piece} aria-label={color(piece === piece.toUpperCase() ? "white" : "black") + " " + piece.toUpperCase()}
                onClick={() => setBrush(piece)}>
                {sprite(piece)}
            </button>)}
        </div>
        <div className={styles.row}>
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
    </dialog>;
}
