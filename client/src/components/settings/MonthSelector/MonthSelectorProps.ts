interface MonthSelectorProps {
    date: Date;
    onMonthChange: (date: Date) => void;
    locked: boolean;
}

export default MonthSelectorProps;
