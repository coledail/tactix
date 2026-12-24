import { Classification } from "shared/constants/Classification";

import iconClassificationsBrilliant from "@assets/img/classifications/brilliant.svg";
import iconClassificationsCritical from "@assets/img/classifications/critical.svg";
import iconClassificationsBest from "@assets/img/classifications/best.svg";
import iconClassificationsExcellent from "@assets/img/classifications/excellent.svg";
import iconClassificationsOkay from "@assets/img/classifications/okay.svg";
import iconClassificationsInaccuracy from "@assets/img/classifications/inaccuracy.svg";
import iconClassificationsMistake from "@assets/img/classifications/mistake.svg";
import iconClassificationsBlunder from "@assets/img/classifications/blunder.svg";
import iconClassificationsForced from "@assets/img/classifications/forced.svg";
import iconClassificationsTheory from "@assets/img/classifications/theory.svg";
import iconClassificationsTricky from "@assets/img/classifications/tricky.svg";

import iconClassificationsLoading from "@assets/img/classifications/loading.svg";
import iconClassificationsError from "@assets/img/classifications/error.svg";

export const classificationImages = {
    [Classification.BRILLIANT]: iconClassificationsBrilliant,
    [Classification.CRITICAL]: iconClassificationsCritical,
    [Classification.BEST]: iconClassificationsBest,
    [Classification.EXCELLENT]: iconClassificationsExcellent,
    [Classification.OKAY]: iconClassificationsOkay,
    [Classification.INACCURACY]: iconClassificationsInaccuracy,
    [Classification.MISTAKE]: iconClassificationsMistake,
    [Classification.BLUNDER]: iconClassificationsBlunder,
    [Classification.FORCED]: iconClassificationsForced,
    [Classification.THEORY]: iconClassificationsTheory,
    [Classification.TRICKY]: iconClassificationsTricky
};

export const loadingClassificationIcon = iconClassificationsLoading;

export const errorClassificationIcon = iconClassificationsError;

export const classificationColours = {
    [Classification.BRILLIANT]: "#29b6ad",
    [Classification.CRITICAL]: "#6596c2",
    [Classification.BEST]: "#7fa650",
    [Classification.EXCELLENT]: "#7fa650",
    [Classification.OKAY]: "#82966f",
    [Classification.INACCURACY]: "#e8b83d",
    [Classification.MISTAKE]: "#e58936",
    [Classification.BLUNDER]: "#cc3d3a",
    [Classification.FORCED]: "#82966f",
    [Classification.THEORY]: "#b38d6a",
    [Classification.TRICKY]: "#843dd1"
};

export const classificationNames = {
    [Classification.BRILLIANT]: "classifications.brilliant",
    [Classification.CRITICAL]: "classifications.critical",
    [Classification.BEST]: "classifications.best",
    [Classification.EXCELLENT]: "classifications.excellent",
    [Classification.OKAY]: "classifications.okay",
    [Classification.INACCURACY]: "classifications.inaccuracy",
    [Classification.MISTAKE]: "classifications.mistake",
    [Classification.BLUNDER]: "classifications.blunder",
    [Classification.FORCED]: "classifications.forced",
    [Classification.THEORY]: "classifications.theory",
    [Classification.TRICKY]: "classifications.tricky"
};

export const inalterableClassifications = [
    Classification.BRILLIANT,
    Classification.CRITICAL,
    Classification.BEST,
    Classification.FORCED,
    Classification.THEORY
];