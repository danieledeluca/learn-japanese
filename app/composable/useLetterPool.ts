import { useLocalStorage } from '@vueuse/core';

import alphabets from '~/assets/alphabets.json';

function shuffle<T>(array: T[]) {
    const shuffledArray = [...array];

    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [shuffledArray[i]!, shuffledArray[j]!] = [shuffledArray[j]!, shuffledArray[i]!];
    }

    return shuffledArray;
}

/** Picks random letters, where a letter with a higher weight is more likely to be picked. */
function pickWeighted(letters: Letter[], amount: number, getWeight: (letter: Letter) => number) {
    return letters
        .map((letter) => ({ letter, rank: Math.random() ** (1 / getWeight(letter)) }))
        .sort((a, b) => b.rank - a.rank)
        .slice(0, amount)
        .map(({ letter }) => letter);
}

export function useLetterPool(gameOptions: Ref<GameOptions>) {
    const letterPool = useLocalStorage<LetterPool>('letter-pool', {
        ideograms: [],
        translations: [],
        totals: 0,
    });

    const selectedAlphabet = computed<Letter[]>(() => {
        return gameOptions.value.alphabet
            ? alphabets[gameOptions.value.alphabet]
            : [];
    });

    // Options saved before groups existed do not have them
    const selectedGroups = computed(() => gameOptions.value.groups ?? DEFAULT_GROUPS);
    const groupLetters = computed(() => getGroupLetters(selectedGroups.value));

    function generateLetterPool(
        amount: number,
        getWeight: (letter: Letter) => number,
        requiredIdeograms: string[] = [],
    ) {
        const required = selectedAlphabet.value.filter((letter) => requiredIdeograms.includes(letter.ideogram));
        const others = selectedAlphabet.value.filter((letter) => {
            return groupLetters.value.includes(letter.translation) && !requiredIdeograms.includes(letter.ideogram);
        });
        const letters = [
            ...required,
            ...pickWeighted(others, Math.max(0, amount - required.length), getWeight),
        ];

        letterPool.value.ideograms = shuffle(letters.map((letter) => letter.ideogram));
        letterPool.value.translations = shuffle(letters.map((letter) => letter.translation));
        letterPool.value.totals = letters.length;
    }

    function resetLetterPool() {
        letterPool.value.ideograms = [];
        letterPool.value.translations = [];
        letterPool.value.totals = 0;
    }

    return {
        letterPool,
        selectedAlphabet,
        selectedGroups,
        groupLetters,
        generateLetterPool,
        resetLetterPool,
    };
}
