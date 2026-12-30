import { mountSuspended } from '@nuxt/test-utils/runtime';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type GameStore = ReturnType<typeof useGameStore>;

const TRANSITION_DELAY = 1000;

let unmount: (() => void) | undefined;

/** Loads the store from the current localStorage, as a page load does. */
async function loadStore(prerenderedState?: Record<string, unknown>) {
    unmount?.();

    const pinia = createPinia();

    if (prerenderedState) {
        pinia.state.value.game = prerenderedState;
    }

    setActivePinia(pinia);

    let store!: GameStore;

    const wrapper = await mountSuspended(defineComponent({
        setup() {
            store = useGameStore(pinia);

            return () => h('div');
        },
    }));

    unmount = () => {
        wrapper.unmount();
        store.$dispose();
    };

    return store;
}

async function startGame(amount = 15) {
    const store = await loadStore();

    store.gameOptions.alphabet = 'hiragana';
    store.gameOptions.amount = amount;
    store.startGame();
    await nextTick();

    return store;
}

function getTranslation(store: GameStore, ideogram: string) {
    return store.selectedAlphabet.find((letter) => letter.ideogram === ideogram)!.translation;
}

async function pick(store: GameStore, ideogram: string, translation: string) {
    store.toggleLetterSelection('ideogram', ideogram);
    store.toggleLetterSelection('translation', translation);
    await nextTick();
    await nextTick();
}

async function pickWrong(store: GameStore) {
    const ideogram = store.letterPool.ideograms[0]!;
    const right = getTranslation(store, ideogram);
    const translation = store.letterPool.translations.find((value) => value !== right)!;

    await pick(store, ideogram, translation);

    return { ideogram, translation };
}

async function finishGame(store: GameStore) {
    for (const ideogram of store.letterPool.ideograms) {
        await pick(store, ideogram, getTranslation(store, ideogram));
    }
}

describe('game store', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.useFakeTimers({
            toFake: ['setTimeout', 'clearTimeout', 'Date'],
        });
    });

    afterEach(() => {
        unmount?.();
        unmount = undefined;
        vi.useRealTimers();
    });

    it('does not start without an alphabet and an amount', async () => {
        const store = await loadStore();

        store.startGame();
        expect(store.gameStatus).toBe('idle');

        store.gameOptions.alphabet = 'katakana';
        store.startGame();
        expect(store.gameStatus).toBe('idle');
    });

    it('starts with matching ideograms and translations', async () => {
        const store = await startGame(30);

        expect(store.gameStatus).toBe('playing');
        expect(store.letterPool.totals).toBe(30);
        expect(new Set(store.letterPool.ideograms).size).toBe(30);
        expect(store.letterPool.ideograms.map((ideogram) => getTranslation(store, ideogram)).sort())
            .toEqual([...store.letterPool.translations].sort());
    });

    it('marks a right match as done', async () => {
        const store = await startGame();
        const ideogram = store.letterPool.ideograms[0]!;
        const translation = getTranslation(store, ideogram);

        await pick(store, ideogram, translation);

        expect(store.gameScore).toMatchObject({ corrects: 1, errors: 0 });
        expect(store.getLetterStatus('ideogram', ideogram)).toBe('correct');

        vi.advanceTimersByTime(TRANSITION_DELAY);

        expect(store.getLetterStatus('ideogram', ideogram)).toBe('done');
        expect(store.getLetterStatus('translation', translation)).toBe('done');
    });

    it('unlocks the letters after a wrong match', async () => {
        const store = await startGame();
        const { ideogram, translation } = await pickWrong(store);

        expect(store.gameScore).toMatchObject({ corrects: 0, errors: 1 });
        expect(store.getLetterStatus('ideogram', ideogram)).toBe('error');

        vi.advanceTimersByTime(TRANSITION_DELAY);

        expect(store.getLetterStatus('ideogram', ideogram)).toBeUndefined();
        expect(store.getLetterStatus('translation', translation)).toBeUndefined();
    });

    it('finishes with time and precision over the attempts', async () => {
        const store = await startGame();

        for (let i = 0; i < 5; i++) {
            await pickWrong(store);
            vi.advanceTimersByTime(TRANSITION_DELAY);
        }

        await finishGame(store);

        expect(store.gameStatus).toBe('finished');
        expect(store.showModal).toBe(true);
        expect(store.gameScore).toMatchObject({ corrects: 15, errors: 5 });
        expect(store.gameTime).toBe('00:00:05');
        expect(store.gamePrecision).toBe('75.00');
    });

    it('replays with the same options and a clean score', async () => {
        const store = await startGame();

        await finishGame(store);
        store.startGame();

        expect(store.gameStatus).toBe('playing');
        expect(store.letterPool.totals).toBe(15);
        expect(store.gameScore).toMatchObject({ corrects: 0, errors: 0 });
        expect(store.letterPool.ideograms.every((ideogram) => !store.getLetterStatus('ideogram', ideogram))).toBe(true);
    });

    describe('after a page reload', () => {
        it('resumes the game even if the prerendered state is idle', async () => {
            const store = await startGame();
            const { ideograms } = store.letterPool;

            await pick(store, ideograms[0]!, getTranslation(store, ideograms[0]!));

            const reloaded = await loadStore({
                gameStatus: 'idle',
                gameOptions: {},
                gameScore: { corrects: 0, errors: 0 },
                letterPool: { ideograms: [], translations: [], totals: 0 },
                showModal: false,
            });

            expect(reloaded.gameStatus).toBe('playing');
            expect(reloaded.gameOptions).toEqual({ alphabet: 'hiragana', amount: 15 });
            expect(reloaded.gameScore.corrects).toBe(1);
            expect(reloaded.letterPool.ideograms).toEqual(ideograms);
        });

        it('settles the interrupted transitions', async () => {
            const store = await startGame();
            const wrong = await pickWrong(store);
            const right = store.letterPool.ideograms
                .filter((ideogram) => ideogram !== wrong.ideogram)
                .find((ideogram) => getTranslation(store, ideogram) !== wrong.translation)!;

            await pick(store, right, getTranslation(store, right));

            const reloaded = await loadStore();

            expect(reloaded.getLetterStatus('ideogram', wrong.ideogram)).toBeUndefined();
            expect(reloaded.getLetterStatus('translation', wrong.translation)).toBeUndefined();
            expect(reloaded.getLetterStatus('ideogram', right)).toBe('done');
        });

        it('shows the results of a finished game', async () => {
            const store = await startGame();

            await pickWrong(store);
            vi.advanceTimersByTime(TRANSITION_DELAY);
            await finishGame(store);

            const reloaded = await loadStore();

            expect(reloaded.showModal).toBe(true);
            expect(reloaded.gameTime).toBe('00:00:01');
            expect(reloaded.gamePrecision).toBe('93.75');
            expect(reloaded.mistakes).toHaveLength(2);
        });
    });

    it('pronounces the ideogram on a right match only', async () => {
        const speak = vi.fn();

        vi.stubGlobal('speechSynthesis', Object.assign(new EventTarget(), {
            getVoices: () => [
                { lang: 'ja-JP', localService: true },
            ],
            cancel: vi.fn(),
            speak,
        }));
        vi.stubGlobal('SpeechSynthesisUtterance', class {
            constructor(public text: string) {}
        });

        const store = await startGame();
        const { ideogram } = await pickWrong(store);

        expect(speak).not.toHaveBeenCalled();

        vi.advanceTimersByTime(TRANSITION_DELAY);
        await pick(store, ideogram, getTranslation(store, ideogram));

        expect(speak).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ text: ideogram }));

        vi.unstubAllGlobals();
    });

    describe('groups', () => {
        it('split each alphabet without gaps or repetitions', async () => {
            const store = await loadStore();

            for (const alphabet of ['hiragana', 'katakana'] as const) {
                store.gameOptions.alphabet = alphabet;

                expect(getGroupLetters(ALL_GROUPS).sort())
                    .toEqual(store.selectedAlphabet.map((letter) => letter.translation).sort());
            }
        });

        it('leaves the combinations out until they are selected', async () => {
            const store = await loadStore();

            expect(store.groupLetters).toHaveLength(71);
            expect(store.groupLetters).not.toContain('kya');

            store.setGroups(ALL_GROUPS);

            expect(store.groupLetters).toHaveLength(104);
            expect(store.groupLetters).toContain('kya');
        });

        it('starts with the letters of the selected groups only', async () => {
            const store = await loadStore();

            store.gameOptions.alphabet = 'katakana';
            store.setGroups(['ya', 'pa']);
            store.gameOptions.amount = 8;
            store.startGame();

            expect([...store.letterPool.translations].sort()).toEqual([
                'pa',
                'pe',
                'pi',
                'po',
                'pu',
                'ya',
                'yo',
                'yu',
            ]);
        });

        it('does not start without groups', async () => {
            const store = await loadStore();

            store.gameOptions.alphabet = 'hiragana';
            store.gameOptions.amount = 5;
            store.setGroups([]);
            store.startGame();

            expect(store.gameStatus).toBe('idle');
        });

        it('adapts the amount to the available letters', async () => {
            const store = await loadStore();

            store.gameOptions.amount = 30;
            store.setGroups(['a', 'ka']);
            expect(store.gameOptions.amount).toBe(10);

            // All the letters stay selected when a group is added
            store.setGroups(['a', 'ka', 'sa']);
            expect(store.gameOptions.amount).toBe(15);

            store.gameOptions.amount = 5;
            store.setGroups(['a', 'ka']);
            expect(store.gameOptions.amount).toBe(5);
        });

        it('keeps the groups after a reset and a page reload', async () => {
            const store = await loadStore();

            store.setGroups(['a']);
            store.resetGame();
            await nextTick();

            expect((await loadStore()).selectedGroups).toEqual(['a']);
        });

        it('offers amounts up to the total', () => {
            expect(getAmountOptions(71)).toEqual([5, 15, 30, 50, 71]);
            expect(getAmountOptions(15)).toEqual([5, 15]);
            expect(getAmountOptions(3)).toEqual([3]);
            expect(getAmountOptions(0)).toEqual([]);
        });
    });

    describe('review', () => {
        it('keeps both confused letters as mistakes', async () => {
            const store = await startGame();
            const { ideogram, translation } = await pickWrong(store);

            expect(store.mistakes).toHaveLength(2);
            expect(store.mistakes).toContain(ideogram);
            expect(store.mistakes.map((mistake) => getTranslation(store, mistake))).toContain(translation);
        });

        it('starts a review with the mistakes and a clean score', async () => {
            const store = await startGame();

            await pickWrong(store);
            vi.advanceTimersByTime(TRANSITION_DELAY);
            await finishGame(store);

            const mistakes = [...store.mistakes];

            store.reviewMistakes();

            expect(store.gameStatus).toBe('playing');
            expect(store.letterPool.totals).toBe(5);
            expect(store.letterPool.ideograms).toEqual(expect.arrayContaining(mistakes));
            expect(store.gameScore).toMatchObject({ corrects: 0, errors: 0 });
            expect(store.mistakes).toEqual([]);
        });

        it('reviews every mistake when they exceed the minimum amount', async () => {
            const store = await startGame();
            const mistakes = store.letterPool.ideograms.slice(0, 8);

            store.mistakes = [...mistakes];
            store.reviewMistakes();

            expect([...store.letterPool.ideograms].sort()).toEqual([...mistakes].sort());
        });

        it('raises the level on a mistake and lowers it in a later clean game', async () => {
            const getLevels = () => JSON.parse(localStorage.getItem('letter-levels') ?? '{}');
            const store = await startGame(71);
            const { ideogram } = await pickWrong(store);

            vi.advanceTimersByTime(TRANSITION_DELAY);
            await finishGame(store);
            expect(getLevels()[ideogram]).toBe(1);

            store.startGame();
            await finishGame(store);
            expect(getLevels()[ideogram]).toBe(0);
        });

        it('picks the letters with a higher level more often', async () => {
            localStorage.setItem('letter-levels', JSON.stringify({ あ: 5 }));

            const store = await startGame();
            let picks = 0;

            for (let i = 0; i < 300; i++) {
                store.startGame();
                picks += store.letterPool.ideograms.includes('あ')
                    ? 1
                    : 0;
            }

            // Without weights あ would be picked about 63 times (15 letters out of 71)
            expect(picks).toBeGreaterThan(150);
        });
    });

    it('ignores leftover letter statuses when a game starts', async () => {
        localStorage.setItem('letter-statuses', JSON.stringify([
            ['ideogram:あ', 'done'],
            ['translation:a', 'done'],
        ]));

        const store = await startGame(71);

        expect(store.getLetterStatus('ideogram', 'あ')).toBeUndefined();
    });
});
