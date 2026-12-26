import React from "react";
import Select from "react-select";

interface DropdownSettingProps<Option> {
    options: Option[];
    value: Option | undefined;
    ariaLabel: string;
    onSelect: (option: Option) => void;
}

function DropdownSetting<Option extends { label: string; value: string | number }>({
    options, value, ariaLabel, onSelect
}: DropdownSettingProps<Option>) {
    return <Select<Option>
        options={options}
        value={value ?? null}
        aria-label={ariaLabel}
        getOptionValue={option => String(option.value)}
        onChange={option => {
            if (option) onSelect(option);
        }}
        isSearchable={false}
        theme={baseTheme => ({
            ...baseTheme,
            colors: {
                ...baseTheme.colors,
                primary: "var(--color-focus)",
                primary25: "var(--color-surface-hover)",
                primary50: "var(--color-primary)",
                primary75: "var(--color-primary)",
                danger: "var(--color-danger-text)",
                dangerLight: "var(--color-danger-background)",
                neutral0: "var(--color-surface-raised)",
                neutral5: "var(--color-surface)",
                neutral10: "var(--color-control)",
                neutral20: "var(--color-border)",
                neutral30: "var(--color-border-strong)",
                neutral40: "var(--color-text-muted)",
                neutral50: "var(--color-text-muted)",
                neutral60: "var(--color-text-muted)",
                neutral70: "var(--color-text)",
                neutral80: "var(--color-text)",
                neutral90: "var(--color-text)"
            }
        })}
        styles={{
            container: baseStyles => ({
                ...baseStyles,
                marginLeft: "var(--dropdown-setting-margin-left, 0px)"
            }),
            control: (baseStyles, state) => ({
                ...baseStyles,
                width: "var(--dropdown-setting-width, 200px)",
                backgroundColor: "var(--color-control)",
                border: "1px solid var(--color-border-strong)",
                borderRadius: "10px",
                cursor: "pointer",
                transitionDuration: "0.3s",
                borderColor: state.isFocused ? "var(--color-focus)" : "var(--color-border-strong)",
                boxShadow: state.isFocused ? "0 0 0 1px var(--color-focus)" : "none",
                ":hover": { borderColor: "var(--color-focus)" }
            }),
            dropdownIndicator: (baseStyles, state) => ({
                ...baseStyles,
                color: state.isFocused ? "var(--color-accent)" : "var(--color-text-muted)",
                ":hover": { color: "var(--color-accent)" }
            }),
            singleValue: baseStyles => ({
                ...baseStyles,
                display: "flex",
                alignItems: "center",
                color: "var(--color-text)"
            }),
            menu: baseStyles => ({
                ...baseStyles,
                width: "var(--dropdown-setting-width, 200px)",
                zIndex: 100000,
                backgroundColor: "var(--color-surface-raised)",
                border: "1px solid var(--color-border)",
                color: "var(--color-text)",
                left: 0
            }),
            menuList: baseStyles => ({
                ...baseStyles,
                scrollbarGutter: "stable"
            }),
            option: (baseStyles, state) => ({
                ...baseStyles,
                cursor: "pointer",
                transitionDuration: "0.3s",
                backgroundColor: state.isSelected
                    ? "var(--color-primary)"
                    : state.isFocused ? "var(--color-surface-hover)" : "transparent",
                boxShadow: state.isSelected ? "inset 3px 0 0 var(--color-accent)" : undefined,
                color: state.isDisabled ? "var(--color-text-muted)" : "var(--color-text)",
                ":active": { backgroundColor: "var(--color-primary)" }
            })
        }}
        maxMenuHeight={400}
    />;
}

export default DropdownSetting;
