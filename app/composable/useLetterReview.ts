import { useLocalStorage } from '@vueuse/core';

const MAX_LEVEL = 5;

/**
 * Tracks the letters to review.
 * A level grows with each mistake and drops when a letter is matched in a game without mistakes on it.
 */
export function useLetterReview(selectedAlphabet: Ref<Letter[]>) {
    const letterLevels = useLocalStorage<Record<string, number>>('letter-levels', {});
    const mistakes = useLocalStorage<string[]>('game-mistakes', []);

    function getLetterLevel(ideogram: string) {
        return letterLevels.value[ideogram] ?? 0;
    }

    function getLetterWeight(letter: Letter) {
        return 1 + 2 * getLetterLevel(letter.ideogram);
    }

    function recordMistake(ideogram: string) {
        letterLevels.value[ideogram] = Math.min(MAX_LEVEL, getLetterLevel(ideogram) + 1);

        if (!mistakes.value.includes(ideogram)) {
            mistakes.value.push(ideogram);
        }
    }

    function recordMatch(ideogram: string, translation: string, isMatch: boolean) {
        if (!isMatch) {
            const confused = selectedAlphabet.value.find((letter) => letter.translation === translation);

            // Both letters were mixed up, so both need a review
            recordMistake(ideogram);

            if (confused) {
                recordMistake(confused.ideogram);
            }

            return;
        }

        if (!mistakes.value.includes(ideogram)) {
            letterLevels.value[ideogram] = Math.max(0, getLetterLevel(ideogram) - 1);
        }
    }

    function resetMistakes() {
        mistakes.value = [];
    }

    return {
        mistakes,
        getLetterWeight,
        recordMatch,
        resetMistakes,
    };
}
