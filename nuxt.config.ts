// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
    compatibilityDate: '2025-07-15',
    devtools: {
        enabled: true,
    },
    modules: [
        '@nuxt/eslint',
        '@nuxt/ui',
        '@pinia/nuxt',
        '@vite-pwa/nuxt',
    ],
    css: ['~/assets/css/main.css'],
    eslint: {
        config: {
            standalone: false,
        },
    },
    routeRules: {
        '/': {
            prerender: true,
        },
        '/game': {
            ssr: false,
            prerender: true,
        },
    },
    icon: {
        clientBundle: {
            scan: true,
        },
    },
    pwa: {
        registerType: 'autoUpdate',
        manifest: {
            name: 'Learn Japanese',
            short_name: 'Learn Japanese',
            description: 'Learn hiragana and katakana with free, interactive matching games',
            theme_color: '#ffffff',
            background_color: '#f0f0f0',
            display: 'standalone',
            orientation: 'portrait',
            start_url: '/',
            scope: '/',
            icons: [
                {
                    src: '/pwa-64x64.png',
                    sizes: '64x64',
                    type: 'image/png',
                },
                {
                    src: '/pwa-192x192.png',
                    sizes: '192x192',
                    type: 'image/png',
                },
                {
                    src: '/pwa-512x512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'any',
                },
                {
                    src: '/maskable-icon-512x512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'maskable',
                },
            ],
        },
        generateSW: {
            globPatterns: ['**/*.{js,css,html,png,svg,ico}'],
        },
        client: {
            installPrompt: true,
        },
        devOptions: {
            enabled: true,
            type: 'module',
        },
    },
});
