interface SwitchSettingProps {
    ariaLabel: string;
    checked: boolean;
    disabled?: boolean;
    onChange: (checked: boolean) => void;
}

export default SwitchSettingProps;