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
        expect(store.gameScore).toMatchObject({
            time: '00:00:05',
            precision: '75.00',
            corrects: 15,
            errors: 5,
        });
    });

    it('replays with the same options and a clean score', async () => {
        const store = await startGame();

        await finishGame(store);
        store.replayGame();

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
                gameScore: {
                    time: '',
                    precision: '',
                    corrects: 0,
                    errors: 0,
                },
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
            await finishGame(await startGame());

            expect((await loadStore()).showModal).toBe(true);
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
