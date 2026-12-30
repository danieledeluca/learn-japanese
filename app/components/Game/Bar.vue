<script setup lang="ts">
const gameStore = useGameStore();
const { canSpeak, gameScore, isSoundEnabled, letterPool } = storeToRefs(gameStore);
</script>

<template>
    <div class="pointer-events-none fixed inset-0 bottom-4 grid w-full items-end sm:bottom-6 lg:bottom-8">
        <UContainer>
            <UCard variant="subtle" class="pointer-events-auto bg-default/75 backdrop-blur-sm">
                <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-6">
                    <div class="flex items-center gap-2">
                        <UIcon name="i-lucide-x" class="size-5 text-error" />
                        <span class="font-bold">{{ gameScore.errors }}</span>
                    </div>
                    <div class="flex justify-center gap-2">
                        <UButton
                            color="neutral"
                            label="New game"
                            icon="i-lucide-rotate-ccw"
                            aria-label="New game"
                            :ui="{ label: 'max-[22.5rem]:hidden' }"
                            @click="gameStore.resetGame"
                        />
                        <UButton
                            v-if="canSpeak"
                            variant="soft"
                            color="neutral"
                            :icon="isSoundEnabled ? 'i-lucide-volume-2' : 'i-lucide-volume-x'"
                            aria-label="Pronunciation"
                            :aria-pressed="isSoundEnabled"
                            @click="gameStore.toggleSound"
                        />
                    </div>
                    <div class="flex items-center justify-end gap-2">
                        <span class="font-bold">{{ gameScore.corrects }}/{{ letterPool.totals }}</span>
                        <UIcon name="i-lucide-languages" class="size-5 text-primary" />
                    </div>
                </div>
            </UCard>
        </UContainer>
    </div>
</template>
