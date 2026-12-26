import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Markdown from 'vite-plugin-md';
import code from '@yankeeinlondon/code-builder'
import meta from '@yankeeinlondon/meta-builder'
import link from '@yankeeinlondon/link-builder'
import { ViteToml } from 'vite-plugin-toml'
// GitHub Pages serves static files. Give each public history route an entry
// so shared links work without a rewrite service or a custom error page.
const staticEntries = {
    name: 'island-static-routes',
    enforce: 'post',
    apply: 'build',
    generateBundle(_, bundle) {
        const source = bundle['index.html'].source
        for (const path of ['about', 'blog', 'skills', 'projects', 'relax', 'relax/game2048']) {
            this.emitFile({ type: 'asset', fileName: path + '/index.html', source })
        }
    },
}

export default defineConfig({
    plugins: [
        vue({
            include: [/\.vue$/, /\.md$/],// vue插件默认只处理.vue文件，通过该参数配置让其也处理一下.md文件
        }),
        // 为了解决 Error [ERR_PACKAGE_PATH_NOT_EXPORTED], 在package.json增加 "type": "module"
        Markdown({
            builders: [meta(), code(), link()],
            // markdownItSetup(md) {
            //     md.use(mdkatex, {
            //         katex: xKatex
            //     });
            // },
        }),
        ViteToml(),
        staticEntries,
    ],
    base: '/',
})
