// The browser reports logical processors, not guaranteed available CPU time.
export function getAnalysisWorkerLimits(logicalProcessors = 2) {
    const maximum = Number.isFinite(logicalProcessors) && logicalProcessors >= 1
        ? Math.floor(logicalProcessors) : 2;
    return {
        maximum,
        recommended: Math.max(1, Math.floor(maximum * 0.75)),
        automatic: Math.min(maximum, maximum >= 4 ? 4 : 2)
    };
}

export function getAnalysisWorkerCount(logicalProcessors = 2, requested?: number | null) {
    const { maximum, automatic } = getAnalysisWorkerLimits(logicalProcessors);
    if (typeof requested !== "number" || !Number.isInteger(requested) || requested < 1)
        return automatic;
    return Math.min(requested, maximum);
}

export const liveUpdateInterval = 150;
export const progressUpdateInterval = 200;
const interactionQuietPeriod = 200;

let interactionUntil = 0;
let openDialogs = 0;
const waitingForDialog = new Set<() => void>();

export function prioritizeInteraction() {
    interactionUntil = Date.now() + interactionQuietPeriod;
}

export function deferAnalysisWhileDialogOpen() {
    openDialogs++;
    return () => {
        openDialogs--;
        prioritizeInteraction();
        if (!openDialogs) {
            const waiting = [...waitingForDialog];
            waitingForDialog.clear();
            waiting.forEach(resume => resume());
        }
    };
}

// Coalesce presentation updates without delaying or discarding engine results.
// A final result bypasses the throttle; cancellation discards pending UI work.
export function createAnalysisPublisher<T>(interval: number, publish: (value: T) => void) {
    let pending: { value: T } | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let nextUpdate = 0;

    function schedule() {
        if (!pending || timer !== undefined) return;
        if (openDialogs) {
            waitingForDialog.add(schedule);
            return;
        }
        timer = setTimeout(() => {
            timer = undefined;
            if (openDialogs || Date.now() < interactionUntil) {
                schedule();
                return;
            }
            if (!pending) return;
            const { value } = pending;
            pending = undefined;
            nextUpdate = Date.now() + interval;
            publish(value);
        }, Math.max(0, nextUpdate - Date.now(), interactionUntil - Date.now()));
    }

    function cancel() {
        clearTimeout(timer);
        timer = undefined;
        waitingForDialog.delete(schedule);
        pending = undefined;
    }

    return {
        push(value: T) {
            if (!pending) nextUpdate = Math.max(nextUpdate, Date.now() + interval);
            pending = { value };
            schedule();
        },
        flush(value: T) {
            cancel();
            publish(value);
        },
        cancel
    };
}
