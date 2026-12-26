import test from "node:test";
import assert from "node:assert/strict";
import { playSound, prepareBoardAudio, releaseBoardAudio } from "../client/src/lib/boardAudio.ts";

function replaceGlobal(t, name, value) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    t.after(() => {
        if (original) Object.defineProperty(globalThis, name, original);
        else delete globalThis[name];
    });
    globalThis[name] = value;
}

test("a denied media play request is handled and the next move can retry", async t => {
    let attempts = 0;
    replaceGlobal(t, "AudioContext", undefined);
    replaceGlobal(t, "Audio", class {
        async play() {
            if (++attempts === 1) throw new DOMException("Blocked", "NotAllowedError");
        }
    });
    await prepareBoardAudio();
    await playSound("move.mp3");
    await playSound("move.mp3");
    assert.equal(attempts, 2);
});

test("a later gesture resumes board audio without replaying blocked moves", async t => {
    let attempts = 0, starts = 0, decodes = 0;
    replaceGlobal(t, "AudioContext", class {
        state = "suspended";
        async resume() {
            if (++attempts === 1) throw new DOMException("Blocked", "NotAllowedError");
            this.state = "running";
        }
        async decodeAudioData() {
            decodes++;
            return {};
        }
        createBuffer() { return { silent: true }; }
        createBufferSource() {
            return {
                connect() {},
                start() { if (!this.buffer.silent) starts++; }
            };
        }
        async close() {}
    });
    t.after(releaseBoardAudio);

    const sound = "data:audio/mpeg;base64,AA==";
    await prepareBoardAudio();
    await playSound(sound);
    assert.equal(starts, 0);
    await prepareBoardAudio();
    await playSound(sound);
    await playSound(sound);
    assert.equal(starts, 2);
    assert.equal(decodes, 1);
});

test("the first move waits for audio started by the original gesture", async t => {
    let primers = 0, starts = 0, finishResume;
    replaceGlobal(t, "AudioContext", class {
        state = "suspended";
        resume() {
            assert.equal(primers, 1);
            return new Promise(resolve => {
                finishResume = () => {
                    this.state = "running";
                    resolve();
                };
            });
        }
        createBuffer() { return { silent: true }; }
        createBufferSource() {
            return {
                connect() {},
                start() {
                    if (this.buffer.silent) primers++;
                    else starts++;
                }
            };
        }
        async decodeAudioData() { return {}; }
        async close() {}
    });
    t.after(releaseBoardAudio);

    const preparing = prepareBoardAudio();
    const playing = playSound("data:audio/mpeg;base64,AA==");
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(starts, 0);
    finishResume();
    await Promise.all([preparing, playing]);
    assert.equal(starts, 1);
});
