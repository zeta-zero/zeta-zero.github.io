import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Markdown from 'vite-plugin-md'
import code from '@yankeeinlondon/code-builder'
import meta from '@yankeeinlondon/meta-builder'
import link from '@yankeeinlondon/link-builder'
import { ViteToml } from 'vite-plugin-toml'
import markdownItMath from './src/plugins/markdown-it-math.js'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        vue({
            include: [/\.vue$/, /\.md$/],
        }),
        Markdown({
            builders: [meta(), code(), link()],
            markdownItSetup(md) {
                md.use(markdownItMath);
            },
        }),
        ViteToml(),
    ],
    resolve: {
        alias: {
            'vue': 'vue/dist/vue.esm-bundler.js'
        },
    },
    base: '/',
})
