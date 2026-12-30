import { useEventListener, useLocalStorage } from '@vueuse/core';

/** Reads Japanese text aloud with the browser voices, when a Japanese one is available. */
export function useSpeech() {
    const isSoundEnabled = useLocalStorage('sound-enabled', true);
    const voice = shallowRef<SpeechSynthesisVoice>();
    const canSpeak = computed(() => !!voice.value);

    const synthesis = import.meta.client
        ? window.speechSynthesis
        : undefined;

    function updateVoice() {
        const voices = synthesis?.getVoices().filter(({ lang }) => /^ja\b|^ja_/i.test(lang)) ?? [];

        // Local voices also work offline
        voice.value = voices.find(({ localService }) => localService) ?? voices[0];
    }

    function speak(text: string) {
        if (!synthesis || !voice.value || !isSoundEnabled.value) {
            return;
        }

        const utterance = new SpeechSynthesisUtterance(text);

        utterance.voice = voice.value;
        utterance.lang = voice.value.lang;
        utterance.rate = 0.8;

        // Do not queue letters when they are matched quickly
        synthesis.cancel();
        synthesis.speak(utterance);
    }

    function toggleSound() {
        isSoundEnabled.value = !isSoundEnabled.value;

        if (!isSoundEnabled.value) {
            synthesis?.cancel();
        }
    }

    onMounted(updateVoice);

    // Some browsers load the voices later
    if (synthesis) {
        useEventListener(synthesis, 'voiceschanged', updateVoice);
    }

    return {
        isSoundEnabled,
        canSpeak,
        speak,
        toggleSound,
    };
}
