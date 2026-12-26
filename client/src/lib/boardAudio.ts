let context: AudioContext | undefined;
const buffers = new Map<string, Promise<AudioBuffer>>();

// Chessground dispatches moves on a timer. Safari needs the original
// gesture to start or resume audio, including after a background pause.
export async function prepareBoardAudio() {
    if (typeof AudioContext === "undefined") return;
    try {
        context ??= new AudioContext();
        if (context.state !== "running") await context.resume();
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

        let buffer = buffers.get(url);
        if (!buffer) {
            buffer = fetch(url)
                .then(response => response.arrayBuffer())
                .then(data => audio.decodeAudioData(data));
            buffers.set(url, buffer);
        }
        const decoded = await buffer;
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
    if (audio) void audio.close().catch(() => undefined);
}
