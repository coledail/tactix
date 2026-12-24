import React from "react";
import { useTranslation } from "react-i18next";
import { pieceThemes } from "@/constants/PieceTheme";
import useSettingsStore from "@/stores/SettingsStore";
import { usePieceTheme } from "@/lib/pieceThemes";
import DropdownSetting from "@/components/settings/DropdownSetting";

function PieceThemeSetting() {
    const { t } = useTranslation("settings");
    const theme = useSettingsStore(state => state.settings.themes.piece);
    const setSettings = useSettingsStore(state => state.setSettings);
    const { unavailable } = usePieceTheme(theme);
    const options = pieceThemes.map(value => ({
        value,
        label: t("boardAndPieces.pieceThemes." + value)
    }));

    return <div style={{ display: "flex", flexDirection: "column", gap: 5, marginLeft: "auto" }}>
        <DropdownSetting
            ariaLabel={t("boardAndPieces.pieceTheme")}
            options={options}
            value={options.find(option => option.value === theme)}
            onSelect={option => {
                if (!option) return;
                setSettings(draft => {
                    draft.themes.piece = option.value;
                    return draft;
                });
            }}
        />
        {unavailable && <small role="status">
            {t("boardAndPieces.pieceThemeUnavailable")}
        </small>}
    </div>;
}

export default PieceThemeSetting;
