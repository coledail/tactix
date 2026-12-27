import React from "react";
import { createPortal } from "react-dom";
import Tooltip from "@/components/common/Tooltip";
import { useTranslation } from "react-i18next";

import renderStateTree from "shared/lib/stateTree/render";
import Button from "@/components/common/Button";
import Dialog from "@/components/common/Dialog";
import TextField from "@/components/common/TextField";
import useCopy from "@/hooks/useCopy";

import downloadPGN from "@/lib/downloadPGN";
import download from "@assets/img/interface/download.svg";
import ShareDialogProps from "./ShareDialogProps";
import * as styles from "./ShareDialog.module.css";

function ShareField({ label, value, fullGame }: {
    label: string;
    value: string;
    fullGame?: boolean;
}) {
    const { t } = useTranslation("common");
    const clipboard = useCopy(value, t("shareGame.copy"));
    const tooltipId = "share-copy-" + label;

    return <section className={styles.section}>
        <div className={styles.sectionHeader}>
            <label className={styles.fieldLabel} htmlFor={"share-" + label}>{label}</label>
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
            id={"share-" + label}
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

    const pgn = renderStateTree(game.stateTree, game);

    return <Dialog
        className={styles.wrapper}
        onClose={onClose}
    >
        <h2 className={styles.title}>
            {t("optionsToolbar.share", { ns: "analysis" })}
        </h2>

        <div className={styles.content}>
            <ShareField label="FEN" value={currentNode.state.fen} />

            <ShareField label="PGN" value={pgn} fullGame />
            <Button icon={download} onClick={() => downloadPGN(pgn)}>{t("shareGame.downloadPGN")}</Button>
        </div>
    </Dialog>;
}

export default ShareDialog;
