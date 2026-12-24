import React from "react";
import { useTranslation } from "react-i18next";
import Select, { components } from "react-select";

import BaseDropdownOption from "./BaseDropdownOption";

import DropdownSettingProps from "./DropdownSettingProps";
import * as styles from "./DropdownSetting.module.css";

const defaultStyles = {
    dropdown: {
        width: "var(--dropdown-setting-width, 200px)",
        backgroundColor: "var(--color-control)",
        border: "1px solid var(--color-border-strong)",
        borderRadius: "10px",
        cursor: "pointer",
        transitionDuration: "0.3s"
    },
    menu: {
        width: "var(--dropdown-setting-width, 200px)",
        zIndex: 100000,
        backgroundColor: "var(--color-surface-raised)",
        border: "1px solid var(--color-border)",
        color: "var(--color-text)"
    },
    option: {
        cursor: "pointer",
        transitionDuration: "0.3s"
    }
};

function DropdownSetting<Option extends BaseDropdownOption>(
    props: DropdownSettingProps<Option>
) {
    const { t } = useTranslation("common");

    function getMenuOffset() {
        const dropdownWidth = (
            props.dropdownStyle?.width || defaultStyles.dropdown.width
        );
        const menuWidth = props.menuStyle?.width || defaultStyles.menu.width;

        if (props.menuAlignment == "left") {
            return "0px";
        } else if (props.menuAlignment == "center") {
            return `calc((${dropdownWidth} / 2) - (${menuWidth} / 2))`;
        } else {
            return `calc((${menuWidth} * -1) + ${dropdownWidth})`;
        }
    }

    function getLabel(option: BaseDropdownOption) {
        return option.label || t("error");
    }

    return <Select
        options={props.options}
        getOptionLabel={getLabel}
        defaultValue={props.defaultValue}
        value={props.value}
        aria-label={props.ariaLabel}
        onChange={value => props.onSelect?.(value ?? undefined)}
        isSearchable={props.searchable || false}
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
                ...defaultStyles.dropdown,
                borderColor: state.isFocused ? "var(--color-focus)" : "var(--color-border-strong)",
                boxShadow: state.isFocused ? "0 0 0 1px var(--color-focus)" : "none",
                ":hover": { borderColor: "var(--color-focus)" },
                ...props.dropdownStyle
            }),
            dropdownIndicator: (baseStyles, state) => ({
                ...baseStyles,
                color: state.isFocused ? "var(--color-accent)" : "var(--color-text-muted)",
                ":hover": { color: "var(--color-accent)" },
                ...props.dropdownArrowStyle
            }),
            singleValue: baseStyles => ({
                ...baseStyles,
                display: "flex",
                alignItems: "center",
                color: "var(--color-text)",
                ...props.dropdownLabelStyle
            }),
            menu: baseStyles => ({
                ...baseStyles,
                ...defaultStyles.menu,
                left: getMenuOffset(),
                ...props.menuStyle
            }),
            menuList: baseStyles => ({
                ...baseStyles,
                scrollbarGutter: "stable"
            }),
            option: (baseStyles, state) => ({
                ...baseStyles,
                ...defaultStyles.option,
                backgroundColor: state.isSelected
                    ? "var(--color-primary)"
                    : state.isFocused ? "var(--color-surface-hover)" : "transparent",
                color: state.isDisabled ? "var(--color-text-muted)" : "var(--color-text)",
                ":active": { backgroundColor: "var(--color-primary)" },
                ...props.optionStyle
            })
        }}
        components={{
            Control: controlProps => <components.Control
                {...controlProps}
                className={props.dropdownClassName}
            />,
            DropdownIndicator: props.dropdownArrowStyle?.display == "none"
                ? null
                : indicatorProps => <components.DropdownIndicator
                    {...indicatorProps}
                    className={props.dropdownArrowClassName}
                />,
            SingleValue: selectedValueProps => (
                <components.SingleValue
                    {...selectedValueProps}
                    className={props.dropdownLabelClassName}
                >
                    {props.dropdownLabelRenderer
                        ? props.dropdownLabelRenderer?.(selectedValueProps.data)
                        : getLabel(selectedValueProps.data)
                    }
                </components.SingleValue>
            ),
            Menu: menuProps => <components.Menu
                {...menuProps}
                className={props.menuClassName}
            />,
            Option: optionProps => <components.Option
                {...optionProps}
                className={`${styles.optionDefault} ${props.optionClassName || ""}`}
            />
        }}
        maxMenuHeight={400}
        menuPosition={props.menuPositionStrategy}
    />;
}

export default DropdownSetting;
