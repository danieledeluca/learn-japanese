<script setup lang="ts">
const gameStore = useGameStore();
const { gamePrecision, gameScore, gameTime, mistakes, selectedAlphabet, showModal } = storeToRefs(gameStore);

const action = ref<'reset' | 'replay' | 'review'>();

const mistakenLetters = computed(() => {
    return selectedAlphabet.value.filter((letter) => mistakes.value.includes(letter.ideogram));
});

function handleClose() {
    const closeAction = action.value;

    action.value = undefined;

    if (closeAction === 'replay') {
        gameStore.startGame();
        return;
    }

    if (closeAction === 'review') {
        gameStore.reviewMistakes();
        return;
    }

    gameStore.resetGame();
}

function handleReplay() {
    action.value = 'replay';
    showModal.value = false;
}

function handleReview() {
    action.value = 'review';
    showModal.value = false;
}

function handleReset() {
    action.value = 'reset';
    showModal.value = false;
}
</script>

<template>
    <UModal
        v-model:open="showModal"
        title="Congratulations!"
        :ui="{
            content: 'max-w-xl',
            footer: 'flex-wrap justify-end',
        }"
        @after:leave="handleClose"
    >
        <template #body>
            <div class="grid gap-4 sm:grid-cols-3 sm:gap-6">
                <UCard variant="soft">
                    <div class="relative">
                        <div class="font-semibold text-muted uppercase">
                            Errors
                        </div>
                        <div class="text-2xl font-bold">
                            {{ gameScore.errors }}
                        </div>
                        <UIcon name="i-lucide-x" class="absolute top-1 right-1 size-4 text-error" />
                    </div>
                </UCard>
                <UCard variant="soft">
                    <div class="relative">
                        <div class="font-semibold text-muted uppercase">
                            Time
                        </div>
                        <div class="text-2xl font-bold">
                            {{ gameTime }}
                        </div>
                        <UIcon name="i-lucide-timer" class="absolute top-1 right-1 size-4 text-secondary" />
                    </div>
                </UCard>
                <UCard variant="soft">
                    <div class="relative">
                        <div class="font-semibold text-muted uppercase">
                            Precision
                        </div>
                        <div class="text-2xl font-bold">
                            {{ gamePrecision }}%
                        </div>
                        <UIcon name="i-lucide-target" class="absolute top-1 right-1 size-4 text-primary" />
                    </div>
                </UCard>
            </div>
            <div v-if="mistakenLetters.length > 0" class="mt-4 sm:mt-6">
                <div class="mb-2 font-semibold text-muted uppercase">
                    Letters to review
                </div>
                <ul class="flex flex-wrap gap-2">
                    <li v-for="letter in mistakenLetters" :key="letter.ideogram">
                        <UBadge color="neutral" variant="subtle" size="lg">
                            <span lang="ja" class="text-lg">{{ letter.ideogram }}</span>
                            {{ letter.label || letter.translation }}
                        </UBadge>
                    </li>
                </ul>
            </div>
        </template>
        <template #footer>
            <UButton
                v-if="mistakenLetters.length > 0"
                variant="outline"
                color="neutral"
                label="Review mistakes"
                icon="i-lucide-graduation-cap"
                @click="handleReview"
            />
            <UButton
                variant="outline"
                color="neutral"
                label="Play again"
                icon="i-lucide-repeat"
                @click="handleReplay"
            />
            <UButton label="New game" icon="i-lucide-plus" @click="handleReset" />
        </template>
    </UModal>
</template>
