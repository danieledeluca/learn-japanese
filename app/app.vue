<script setup lang="ts">
const colorMode = useColorMode();

useHead({
    titleTemplate: (titleChunk) => {
        return titleChunk
            ? `${titleChunk} | Learn Japanese`
            : 'Learn Japanese';
    },
    meta: [
        {
            name: 'description',
            // eslint-disable-next-line style/max-len
            content: 'Learn hiragana and katakana for free with interactive matching games. Practice Japanese characters, track your progress, and master the alphabet fast.',
        },
        {
            name: 'theme-color',
            content: () => (colorMode.value === 'dark'
                ? '#0f172a'
                : '#ffffff'),
        },
    ],
});
</script>

<template>
    <UApp>
        <NuxtPwaManifest />
        <PwaPrompts />
        <NuxtLayout>
            <NuxtPage />
        </NuxtLayout>
    </UApp>
</template>
