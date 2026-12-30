<script setup lang="ts">
const gameStore = useGameStore();
const { selectedAlphabet, selectedGroups } = storeToRefs(gameStore);

function isSelected(groups: string[]) {
    return groups.every((group) => selectedGroups.value.includes(group));
}

function toggleGroups(groups: string[]) {
    gameStore.setGroups(isSelected(groups)
        ? selectedGroups.value.filter((group) => !groups.includes(group))
        : [
                ...selectedGroups.value,
                ...groups,
            ]);
}

function getIdeogram(group: LetterGroup) {
    return selectedAlphabet.value.find((letter) => letter.translation === group.value)?.ideogram;
}
</script>

<template>
    <div class="grid gap-4">
        <div class="flex justify-center gap-2">
            <UButton
                variant="soft"
                color="neutral"
                label="Select all"
                @click="gameStore.setGroups(ALL_GROUPS)"
            />
            <UButton
                variant="soft"
                color="neutral"
                label="Clear"
                @click="gameStore.setGroups([])"
            />
        </div>
        <div v-for="category in LETTER_CATEGORIES" :key="category.title" class="grid gap-2 sm:grid-cols-[8rem_1fr]">
            <UButton
                :variant="isSelected(category.groups.map((group) => group.value)) ? 'solid' : 'subtle'"
                :aria-pressed="isSelected(category.groups.map((group) => group.value))"
                color="neutral"
                :label="category.title"
                class="self-start"
                block
                @click="toggleGroups(category.groups.map((group) => group.value))"
            />
            <div class="grid gap-2 sm:grid-cols-5" :class="category.isCombination ? 'grid-cols-3' : 'grid-cols-5'">
                <UButton
                    v-for="group in category.groups"
                    :key="group.value"
                    :variant="isSelected([group.value]) ? 'solid' : 'subtle'"
                    :aria-pressed="isSelected([group.value])"
                    :aria-label="`${group.value} row`"
                    color="neutral"
                    class="px-1 whitespace-nowrap"
                    block
                    @click="toggleGroups([group.value])"
                >
                    <span v-if="getIdeogram(group)" lang="ja">{{ getIdeogram(group) }}</span>
                    {{ group.value }}
                </UButton>
            </div>
        </div>
    </div>
</template>
