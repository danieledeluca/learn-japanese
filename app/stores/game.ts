import { useLocalStorage } from '@vueuse/core';
import { skipHydrate } from 'pinia';

import { useLetterMatching } from '~/composable/useLetterMatching';
import { useLetterPool } from '~/composable/useLetterPool';
import { useLetterReview } from '~/composable/useLetterReview';
import { useSpeech } from '~/composable/useSpeech';

export const useGameStore = defineStore('game', () => {
    const toast = useToast();

    const gameStatus = useLocalStorage<GameStatus>('game-status', 'idle');

    const gameTimer = useLocalStorage<GameTimer>('game-timer', {
        start: 0,
        end: 0,
    });
    const gameOptions = useLocalStorage<GameOptions>('game-options', {
        alphabet: undefined,
        amount: undefined,
    });
    const gameScore = useLocalStorage<GameScore>('game-score', {
        corrects: 0,
        errors: 0,
    });

    const gameTime = computed(() => formatDuration(gameTimer.value.end - gameTimer.value.start));
    const gamePrecision = computed(() => calculatePrecision(gameScore.value.corrects, gameScore.value.errors));

    const showModal = ref(gameStatus.value === 'finished');

    const {
        letterPool,
        selectedAlphabet,
        selectedGroups,
        groupLetters,
        generateLetterPool,
        resetLetterPool,
    } = useLetterPool(gameOptions);
    const { mistakes, getLetterWeight, recordMatch, resetMistakes } = useLetterReview(selectedAlphabet);
    const { isSoundEnabled, canSpeak, speak, toggleSound } = useSpeech();
    const {
        selectedLetters,
        getLetterStatus,
        toggleLetterSelection,
        resetMatching,
    } = useLetterMatching(gameScore, selectedAlphabet, (ideogram, translation, isMatch) => {
        recordMatch(ideogram, translation, isMatch);

        if (isMatch) {
            speak(ideogram);
        }
    });

    watch(() => gameScore.value.corrects, (corrects) => {
        if (corrects > 0 && corrects === letterPool.value.totals) {
            finishGame();
        }
    });

    function resetGameTimer() {
        gameTimer.value.start = 0;
        gameTimer.value.end = 0;
    }

    function resetGameScore() {
        gameScore.value.corrects = 0;
        gameScore.value.errors = 0;
    }

    function setGroups(groups: string[]) {
        const { amount } = gameOptions.value;
        const previousTotal = groupLetters.value.length;
        const total = getGroupLetters(groups).length;

        gameOptions.value.groups = groups;

        // Keep "all letters" selected, and never ask for more letters than available
        if (amount && (amount === previousTotal || amount > total)) {
            gameOptions.value.amount = total || undefined;
        }
    }

    function startGame() {
        if (!gameOptions.value.alphabet) {
            toast.add({
                id: 'alphabet',
                color: 'error',
                title: `Please select an alphabet`,
            });

            return;
        }

        if (groupLetters.value.length === 0) {
            toast.add({
                id: 'groups',
                color: 'error',
                title: `Please select at least one group of letters`,
            });

            return;
        }

        if (!gameOptions.value.amount) {
            toast.add({
                id: 'amount',
                color: 'error',
                title: `Please select an amount`,
            });

            return;
        }

        generateLetterPool(gameOptions.value.amount, getLetterWeight);
        beginGame();
    }

    function beginGame() {
        resetGameTimer();
        resetGameScore();
        resetMatching();
        resetMistakes();

        gameStatus.value = 'playing';

        gameTimer.value.start = Date.now();
    }

    function finishGame() {
        gameStatus.value = 'finished';

        gameTimer.value.end = Date.now();

        showModal.value = true;
    }

    function resetGame() {
        gameStatus.value = 'idle';

        gameOptions.value.alphabet = undefined;
        gameOptions.value.amount = undefined;

        resetGameTimer();
        resetGameScore();
        resetLetterPool();
        resetMatching();
        resetMistakes();
    }

    function reviewMistakes() {
        generateLetterPool(MIN_REVIEW_AMOUNT, getLetterWeight, mistakes.value);
        beginGame();
    }

    return {
        // Persisted state must not be overwritten by the prerendered payload
        gameStatus: skipHydrate(gameStatus),
        gameOptions: skipHydrate(gameOptions),
        gameScore: skipHydrate(gameScore),
        gameTime,
        gamePrecision,
        letterPool: skipHydrate(letterPool),
        mistakes: skipHydrate(mistakes),
        selectedAlphabet,
        selectedGroups,
        groupLetters,
        selectedLetters,
        showModal: skipHydrate(showModal),
        isSoundEnabled: skipHydrate(isSoundEnabled),
        canSpeak,
        toggleSound,
        setGroups,
        startGame,
        resetGame,
        reviewMistakes,
        toggleLetterSelection,
        getLetterStatus,
    };
});
