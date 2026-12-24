import React, { useState } from "react";
import Switch from "react-switch";

import { getThemeColour } from "@/lib/theme";

import SwitchSettingProps from "./SwitchSettingProps";

function SwitchSetting({
    defaultChecked,
    disabled,
    onChange
}: SwitchSettingProps) {
    const [ checked, setChecked ] = useState(defaultChecked);

    return <Switch
        checked={checked}
        onChange={newChecked => {
            setChecked(newChecked);
            onChange(newChecked);
        }}
        height={25}
        onColor={getThemeColour("accent")}
        offColor={getThemeColour("border-strong")}
        onHandleColor={getThemeColour("on-accent")}
        offHandleColor={getThemeColour("text")}
        activeBoxShadow="0 0 0 2px var(--color-focus)"
        uncheckedIcon={false}
        checkedIcon={false}
        disabled={disabled}
    />;
}

export default SwitchSetting;