<script setup lang="ts">
const { $pwa } = useNuxtApp();
const toast = useToast();

watch(
    () => $pwa?.showInstallPrompt,
    (show) => {
        if (!show) {
            return;
        }

        toast.add({
            id: 'pwa-install',
            title: 'Install Learn Japanese',
            description: 'Install the app to learn japanese offline.',
            icon: 'i-lucide-download',
            duration: 0,
            actions: [
                {
                    label: 'Install',
                    loadingAuto: true,
                    onClick: async () => {
                        await $pwa?.install();
                    },
                },
                {
                    label: 'Cancel',
                    variant: 'outline',
                    color: 'neutral',
                    onClick: () => {
                        $pwa?.cancelInstall();
                    },
                },
            ],
        });
    },
    { immediate: true },
);

watch(
    () => $pwa?.needRefresh,
    (need) => {
        if (!need) {
            return;
        }

        toast.add({
            id: 'pwa-refresh',
            title: 'Update available',
            description: 'A new versione is available: update the ap to use the latest features.',
            icon: 'i-lucide-refresh-cw',
            duration: 0,
            actions: [
                {
                    label: 'Update now',
                    loadingAuto: true,
                    onClick: async () => {
                        await $pwa?.updateServiceWorker();
                    },
                },
                {
                    label: 'Later',
                    variant: 'outline',
                    color: 'neutral',
                    onClick: () => {
                        $pwa?.cancelPrompt();
                    },
                },
            ],
        });
    },
    { immediate: true },
);
</script>

<template>
    <span class="hidden" />
</template>
