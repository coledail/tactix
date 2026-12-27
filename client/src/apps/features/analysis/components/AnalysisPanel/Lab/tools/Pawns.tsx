import React from "react";
import { useTranslation } from "react-i18next";
import { pawnStructure } from "../pawns";
import type { ToolProps } from "..";
import * as styles from "../Pawns.module.css";

export default function Pawns({ node }: ToolProps) {
    const { t } = useTranslation("labPawns");
    const { white, black, open } = pawnStructure(node.state.fen);
    return <>
        <table className={styles.table}>
            <thead><tr>
                <td/>
                <th scope="col">{t("white")}</th>
                <th scope="col">{t("black")}</th>
            </tr></thead>
            <tbody>
                <tr><th scope="row">{t("islands")}</th><td>{white.islands}</td><td>{black.islands}</td></tr>
                {(["passed", "isolated", "doubled", "protected"] as const).map(key =>
                    <tr key={key}>
                        <th scope="row">{t(key)}</th>
                        {[white, black].map((side, index) =>
                            <td key={index}>{side[key].map(p => p.square).sort().join(" ") || "—"}</td>)}
                    </tr>)}
            </tbody>
        </table>
        <p>{t("open")} · {open.join(" ") || "—"}</p>
        <p>{t("hint")}</p>
    </>;
}
