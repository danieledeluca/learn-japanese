<script setup lang="ts">
const gameStore = useGameStore();
const { gameScore, showModal } = storeToRefs(gameStore);

const action = ref<'reset' | 'replay'>();

function handleClose() {
    const closeAction = action.value;

    action.value = undefined;

    if (closeAction === 'replay') {
        gameStore.replayGame();
        return;
    }

    gameStore.resetGame();
}

function handleReplay() {
    action.value = 'replay';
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
            footer: 'justify-end',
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
                            {{ gameScore.time }}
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
                            {{ gameScore.precision }}%
                        </div>
                        <UIcon name="i-lucide-target" class="absolute top-1 right-1 size-4 text-primary" />
                    </div>
                </UCard>
            </div>
        </template>
        <template #footer>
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
