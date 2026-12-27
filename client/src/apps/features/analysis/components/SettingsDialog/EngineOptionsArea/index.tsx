import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import Tooltip from "@/components/common/Tooltip";
import { floor } from "lodash-es";

import EngineVersion from "shared/constants/EngineVersion";
import EngineArrowType from "@analysis/constants/EngineArrowType";
import useSettingsStore, { defaultSettings } from "@/stores/SettingsStore";
import LogMessage from "@/components/common/LogMessage";
import DropdownSetting from "@/components/settings/DropdownSetting";
import NumberSetting from "@/components/settings/NumberSetting";
import SwitchSetting from "@/components/settings/SwitchSetting";
import Button from "@/components/common/Button";
import { getAnalysisWorkerCount, getAnalysisWorkerLimits } from "@analysis/lib/analysisResponsiveness";

import Separator from "@/components/common/Separator";
import * as categoryStyles from "@/components/settings/Category.module.css";
import * as styles from "../SettingsDialog.module.css";

function EngineOptionsArea() {
    const { t, i18n } = useTranslation(["analysis", "common"]);

    const engineVersionOptions = [
        {
            label: t("settings.engine.defaultVersion"),
            value: EngineVersion.STOCKFISH_19_LITE
        },
        {
            label: "Stockfish 19 Full",
            value: EngineVersion.STOCKFISH_19
        },
        {
            label: "Stockfish 17 Lite",
            value: EngineVersion.STOCKFISH_17_LITE
        }
    ] satisfies { label: string; value: EngineVersion }[];

    const { settings, setSettings } = useSettingsStore();
    const logicalProcessors = navigator.hardwareConcurrency;
    const workerLimits = getAnalysisWorkerLimits(logicalProcessors);
    const workerCount = getAnalysisWorkerCount(logicalProcessors, settings.analysis.engine.workers);

    function setWorkers(workers: number) {
        setSettings(draft => {
            draft.analysis.engine.workers = workers === workerLimits.automatic ? null : workers;
            return draft;
        });
    }

    const engineArrowsOptions = useMemo(() => [
        {
            label: t("disabled", { ns: "common" }),
            value: EngineArrowType.DISABLED
        },
        {
            label: t("settings.engine.suggestionArrows.continuation"),
            value: EngineArrowType.TOP_CONTINUATION
        },
        {
            label: t("settings.engine.suggestionArrows.alternative"),
            value: EngineArrowType.TOP_ALTERNATIVE
        }
    ], [i18n.language]);

    return <div className={categoryStyles.wrapper}>
        <b className={categoryStyles.header}>
            {t("settings.engine.title")}
        </b>
        <Separator className={categoryStyles.separator} />

        <span className={styles.setting}>
            <span>{t("enabled", { ns: "common" })}</span>

            <SwitchSetting
                ariaLabel={t("enabled", { ns: "common" })}
                checked={settings.analysis.engine.enabled}
                onChange={checked => (
                    setSettings(draft => {
                        draft.analysis.engine.enabled = checked;
                        return draft;
                    })
                )}
            />
        </span>

        <div className={styles.setting}>
            <span data-tooltip-id="settings-engine-version">
                {t("settings.engine.version")}
            </span>

            <Tooltip
                id="settings-engine-version"
                content={t("settings.engine.descriptions.version")}
                delayShow={500}
                className={styles.settingDescription}
            />

            <DropdownSetting
                ariaLabel={t("settings.engine.version")}
                options={engineVersionOptions}
                value={engineVersionOptions.find(
                    option => option.value == settings.analysis.engine.version
                )}
                onSelect={option => {
                    setSettings(draft => {
                        draft.analysis.engine.version = option.value;
                        return draft;
                    });
                }}
            />
        </div>

        {([
            { key: "depth", min: 10, max: 99 },
            { key: "lines", min: 1, max: 5 }
        ] as const).map(({ key, min, max }) => {
            const id = `settings-engine-${key}`;
            const value = settings.analysis.engine[key];
            const defaultValue = defaultSettings.analysis.engine[key];

            function setValue(nextValue: number) {
                setSettings(draft => {
                    draft.analysis.engine[key] = nextValue;
                    return draft;
                });
            }

            return <div key={key} className={styles.rangeSetting}>
                <div className={styles.setting}>
                    <label htmlFor={id} data-tooltip-id={`${id}-info`}>
                        {t(`settings.engine.${key}`)}
                    </label>
                    <Tooltip
                        id={`${id}-info`}
                        content={t(`settings.engine.descriptions.${key}`)}
                        delayShow={500}
                        className={styles.settingDescription}
                    />
                    <div className={styles.subsetting}>
                        {value !== defaultValue && <Button onClick={() => setValue(defaultValue)}>
                            {t("reset", { ns: "common" })}
                        </Button>}
                        <output htmlFor={id} className={styles.rangeValue}>{value}</output>
                    </div>
                </div>
                <input
                    id={id}
                    className={styles.slider}
                    type="range"
                    min={min}
                    max={max}
                    step={1}
                    value={value}
                    onChange={event => setValue(event.currentTarget.valueAsNumber)}
                />
            </div>;
        })}

        {settings.analysis.engine.lines < 2
            && <LogMessage theme="warn">
                {t("settings.engine.linesWarning")}
            </LogMessage>
        }

        <div className={styles.rangeSetting}>
            <div className={styles.setting}>
                <label htmlFor="settings-engine-workers" data-tooltip-id="settings-engine-workers-info">
                    {t("settings.engine.workers")}
                </label>
                <Tooltip
                    id="settings-engine-workers-info"
                    content={t("settings.engine.workersDescription")}
                    delayShow={500}
                    className={styles.settingDescription}
                />
                <div className={styles.subsetting}>
                    {workerCount !== workerLimits.automatic && <Button onClick={() => setWorkers(workerLimits.automatic)}>
                        {t("reset", { ns: "common" })}
                    </Button>}
                    <output htmlFor="settings-engine-workers" className={styles.rangeValue}>
                        {workerCount}
                    </output>
                </div>
            </div>
            <input
                id="settings-engine-workers"
                className={styles.slider}
                type="range"
                min={1}
                max={workerLimits.maximum}
                step={1}
                value={workerCount}
                disabled={workerLimits.maximum === 1}
                aria-describedby="settings-engine-workers-limit"
                onChange={event => setWorkers(Number(event.target.value))}
            />
            <div className={styles.workerLimit} id="settings-engine-workers-limit">
                {t("settings.engine.workersLimit", workerLimits)}
            </div>
            {workerCount > workerLimits.recommended && <LogMessage theme="warn">
                {t("settings.engine.workersWarning")}
            </LogMessage>}
        </div>

        <div className={styles.setting}>
            <span data-tooltip-id="settings-engine-time-limit">
                {t("settings.engine.timeLimit")}
            </span>

            <Tooltip
                id="settings-engine-time-limit"
                content={t("settings.engine.descriptions.timeLimit")}
                delayShow={500}
                className={styles.settingDescription}
            />

            <div className={styles.subsetting}>
                <SwitchSetting
                    ariaLabel={t("settings.engine.timeLimit")}
                    checked={settings.analysis.engine.timeLimitEnabled}
                    onChange={checked => (
                        setSettings(draft => {
                            draft.analysis.engine.timeLimitEnabled = checked;
                            return draft;
                        })
                    )}
                />

                <NumberSetting
                    min={0.01}
                    defaultValue={settings.analysis.engine.timeLimit}
                    onChange={value => (
                        setSettings(draft => {
                            draft.analysis.engine.timeLimit = floor(
                                Math.max(0.01, value), 2
                            );
                            return draft;
                        })
                    )}
                    style={{ width: "180px" }}
                />
            </div>
        </div>

        <div className={styles.setting}>
            <span data-tooltip-id="settings-engine-suggestion-arrows">
                {t("settings.engine.suggestionArrows.title")}
            </span>

            <Tooltip
                id="settings-engine-suggestion-arrows"
                delayShow={500}
                className={styles.settingDescription}
            >
                {t("settings.engine.descriptions.suggestionArrows.disabled")}
                <br/><br/>
                {t("settings.engine.descriptions.suggestionArrows.continuation")}
                <br/><br/>
                {t("settings.engine.descriptions.suggestionArrows.alternative")}
            </Tooltip>

            <DropdownSetting
                value={engineArrowsOptions.find(option => (
                    option.value == settings.analysis.engine.suggestionArrows
                ))}
                ariaLabel={t("settings.engine.suggestionArrows.title")}
                options={engineArrowsOptions}
                onSelect={option => {
                    setSettings(draft => {
                        draft.analysis.engine.suggestionArrows = option.value;
                        return draft;
                    });
                }}
            />
        </div>
    </div>;
}

export default EngineOptionsArea;
