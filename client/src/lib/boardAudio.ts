let context: AudioContext | undefined;
let resuming: Promise<void> | undefined;
const buffers = new Map<string, Promise<AudioBuffer>>();

// Chessground dispatches moves on a timer. Safari needs the original
// gesture to start or resume audio, including after a background pause.
export async function prepareBoardAudio() {
    if (typeof AudioContext === "undefined") return;
    try {
        const fresh = !context;
        const audio = context ??= new AudioContext();
        if (!fresh && audio.state === "running") return;

        // Start a silent buffer inside the gesture as well as resuming the
        // context. WebKit can require an actual source start to unlock output.
        const primer = audio.createBufferSource();
        primer.buffer = audio.createBuffer(1, 1, audio.sampleRate);
        primer.connect(audio.destination);
        primer.start();

        const resume = audio.resume();
        resuming = resume;
        try {
            await resume;
        } finally {
            if (resuming === resume) resuming = undefined;
        }
    } catch {
        // A later gesture can retry. Never queue sounds while blocked.
    }
}

export async function playSound(url: string) {
    const audio = context;
    try {
        if (!audio) {
            await new Audio(url).play();
            return;
        }

        const requestedAt = performance.now();
        const resume = resuming;
        let buffer = buffers.get(url);
        if (!buffer) {
            buffer = fetch(url)
                .then(response => response.arrayBuffer())
                .then(data => audio.decodeAudioData(data));
            buffers.set(url, buffer);
        }
        const decoded = await buffer;
        if (audio.state !== "running" && resume) {
            // The first move can arrive before the browser finishes resuming.
            // Bound the wait so denied or interrupted audio cannot play later.
            let timer: ReturnType<typeof setTimeout> | undefined;
            try {
                await Promise.race([
                    resume,
                    new Promise<void>(resolve => {
                        timer = setTimeout(resolve, Math.max(0, 500 - (performance.now() - requestedAt)));
                    })
                ]);
            } finally {
                clearTimeout(timer);
            }
            if (performance.now() - requestedAt >= 500) return;
        }
        if (audio !== context || audio.state !== "running") return;
        const source = audio.createBufferSource();
        source.buffer = decoded;
        source.connect(audio.destination);
        source.start();
    } catch {
        // Playback is optional. This also handles a rejected HTMLMediaElement.play().
        if (audio === context) buffers.delete(url);
    }
}

export function releaseBoardAudio() {
    buffers.clear();
    const audio = context;
    context = undefined;
    resuming = undefined;
    if (audio) void audio.close().catch(() => undefined);
}
