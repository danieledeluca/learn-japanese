import { mountSuspended } from '@nuxt/test-utils/runtime';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useSpeech } from '~/composable/useSpeech';

class FakeSynthesis extends EventTarget {
    voices: Partial<SpeechSynthesisVoice>[] = [];
    speak = vi.fn();
    cancel = vi.fn();
    getVoices = () => this.voices;
}

const ITALIAN = { name: 'Alice', lang: 'it-IT', localService: true };
const REMOTE = { name: 'Google', lang: 'ja-JP', localService: false };
const LOCAL = { name: 'Kyoko', lang: 'ja_JP', localService: true };

let synthesis: FakeSynthesis;

async function loadSpeech(voices: Partial<SpeechSynthesisVoice>[]) {
    synthesis.voices = voices;

    let speech!: ReturnType<typeof useSpeech>;

    await mountSuspended(defineComponent({
        setup() {
            speech = useSpeech();

            return () => h('div');
        },
    }));

    return speech;
}

describe('speech', () => {
    beforeEach(() => {
        localStorage.clear();
        synthesis = new FakeSynthesis();
        vi.stubGlobal('speechSynthesis', synthesis);
        vi.stubGlobal('SpeechSynthesisUtterance', class {
            constructor(public text: string) {}
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('is not available without a Japanese voice', async () => {
        const speech = await loadSpeech([ITALIAN]);

        speech.speak('あ');

        expect(speech.canSpeak.value).toBe(false);
        expect(synthesis.speak).not.toHaveBeenCalled();
    });

    it('is not available when the browser does not support it', async () => {
        vi.stubGlobal('speechSynthesis', undefined);

        const speech = await loadSpeech([]);

        expect(() => speech.speak('あ')).not.toThrow();
        expect(speech.canSpeak.value).toBe(false);
    });

    it('speaks with a local Japanese voice when there is one', async () => {
        const speech = await loadSpeech([ITALIAN, REMOTE, LOCAL]);

        speech.speak('あ');

        expect(synthesis.speak).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ text: 'あ', voice: LOCAL, lang: 'ja_JP' }),
        );
    });

    it('becomes available when the voices load later', async () => {
        const speech = await loadSpeech([]);

        expect(speech.canSpeak.value).toBe(false);

        synthesis.voices = [REMOTE];
        synthesis.dispatchEvent(new Event('voiceschanged'));

        expect(speech.canSpeak.value).toBe(true);
    });

    it('stays silent once the sound is off', async () => {
        const speech = await loadSpeech([LOCAL]);

        speech.toggleSound();
        speech.speak('あ');
        await nextTick();

        expect(synthesis.speak).not.toHaveBeenCalled();
        expect((await loadSpeech([LOCAL])).isSoundEnabled.value).toBe(false);
    });
});
