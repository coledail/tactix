import React, { useState } from "react";
import Postcard from "../AnalysisPanel/Lab/tools/Postcard";
import Worksheet from "../AnalysisPanel/Lab/tools/Worksheet";
import * as lab from "../AnalysisPanel/Lab/Lab.module.css";
import { createPortal } from "react-dom";
import Tooltip from "@/components/common/Tooltip";
import { useTranslation } from "react-i18next";

import renderStateTree from "shared/lib/stateTree/render";
import { positionLink } from "@/lib/positionLink";
import Button from "@/components/common/Button";
import Dialog from "@/components/common/Dialog";
import TextField from "@/components/common/TextField";
import useCopy from "@/hooks/useCopy";

import downloadPGN from "@/lib/downloadPGN";
import download from "@assets/img/interface/download.svg";
import ShareDialogProps from "./ShareDialogProps";
import * as styles from "./ShareDialog.module.css";

function ShareField({ label, value, fullGame, id = label }: {
    id?: string;
    label: string;
    value: string;
    fullGame?: boolean;
}) {
    const { t } = useTranslation("common");
    const clipboard = useCopy(value, t("shareGame.copy"));
    const tooltipId = "share-copy-" + id;

    return <section className={styles.section}>
        <div className={styles.sectionHeader}>
            <label className={styles.fieldLabel} htmlFor={"share-" + id}>{label}</label>
            <Button
                className={styles.copyButton}
                icon={clipboard.icon}
                iconSize="22px"
                tooltipId={tooltipId}
                tooltipContent={clipboard.label}
                onClick={clipboard.copy}
            />
        </div>

        {createPortal(<Tooltip
            id={tooltipId}
            positionStrategy="fixed"
            place="left"
            delayShow={100}
            opacity={1}
            style={{ zIndex: 1100 }}
        />, document.body)}

        <TextField
            id={"share-" + id}
            wrapperClassName={styles.fieldWrapper}
            className={fullGame ? `${styles.field} ${styles.pgn}` : styles.field}
            value={value}
            multiline
            readOnly
            onClick={event => event.currentTarget.select()}
        />
    </section>;
}

function ShareDialog({ game, currentNode, onClose }: ShareDialogProps) {
    const { t } = useTranslation(["common", "analysis"]);

    const [mode, setMode] = useState("links");
    const [notes, setNotes] = useState(false);
    const [node, setNode] = useState(currentNode);
    const pgn = renderStateTree(game.stateTree, game, notes);
    const props = { root: game.stateTree, node, jump: setNode };

    return <Dialog
        className={styles.wrapper}
        onClose={onClose}
    >
        <h2 className={styles.title}>
            {t("optionsToolbar.share", { ns: "analysis" })}
        </h2>

        <div className={styles.content}>
            <div className={lab.lab}>
                <div className={lab.row}>
                    {["links", "image", "sheet"].map(key => <button key={key} aria-pressed={mode === key}
                        onClick={() => setMode(key)}>{key === "links" ? "PGN / FEN" : key === "image"
                            ? t("analysis:reviewTools.image") : t("analysis:labWorksheet.title")}</button>)}
                </div>
                {mode === "image" && <Postcard {...props} node={currentNode}/>}
                <div hidden={mode !== "sheet"}>
                    <section className={lab.lab}><Worksheet {...props}/></section>
                </div>
            </div>
            {mode === "links" && <>
                <ShareField label="FEN" value={currentNode.state.fen} />

                <ShareField id="position" label={t("shareGame.position")}
                    value={positionLink(location.href, currentNode.state.fen)}/>
                <label><input type="checkbox" checked={notes}
                    onChange={event => setNotes(event.target.checked)}/> {t("analysis:reviewTools.include")}</label>
                <ShareField label="PGN" value={pgn} fullGame />
                <Button icon={download} onClick={() => downloadPGN(pgn)}>{t("shareGame.downloadPGN")}</Button>
            </>}
        </div>
    </Dialog>;
}

export default ShareDialog;
