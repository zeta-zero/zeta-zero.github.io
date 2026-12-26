import MarkdownIt from 'markdown-it/dist/markdown-it.js'
import markdownItMath from '../../plugins/markdown-it-math.js'
import 'katex/dist/katex.min.css'
import hljs from 'highlight.js/lib/core'
import c from 'highlight.js/lib/languages/c'
import csharp from 'highlight.js/lib/languages/csharp'
import armasm from 'highlight.js/lib/languages/armasm'
import bash from 'highlight.js/lib/languages/bash'
import xml from 'highlight.js/lib/languages/xml'
import powershell from 'highlight.js/lib/languages/powershell'
import sql from 'highlight.js/lib/languages/sql'
import makefile from 'highlight.js/lib/languages/makefile'
import ini from 'highlight.js/lib/languages/ini'
import lua from 'highlight.js/lib/languages/lua'
import transistor from '../../assets/imgs/npn01.png'

for (const [language, definition] of Object.entries({ c, csharp, armasm, bash, xml, powershell, sql, makefile, ini, lua })) {
  hljs.registerLanguage(language, definition)
}
hljs.registerAliases(['s', 'asm'], { languageName: 'armasm' })
hljs.registerAliases(['cs', 'c#'], { languageName: 'csharp' })

const md = new MarkdownIt({ html: true, linkify: true })
const { escapeHtml } = md.utils

// Legacy posts mix markup with literal command arguments like <Username>.
// Preserve only the formatting present in these files.
function legacyHtml(tokens, index) {
  const tag = tokens[index].content.trim()
  if (/^<br\s*\/?>$/i.test(tag)) return '<br>'
  if (/^<table>[\s\S]*<\/table>$/.test(tag) && !tag.replace(/<\/?(?:table|tr|td)>/g, '').includes('<')) return tag
  if (tag.startsWith('<img src="/src/assets/imgs/npn01.png"')) {
    return '<button type="button" class="zoom" aria-label="放大 NPN 三极管电路图"><img src="' +
      transistor + '" alt="NPN 三极管电路图"></button>'
  }
  if (tag.startsWith('<iframe') && tag.includes('/assets/web/other/skilltree.html')) {
    return '<p><a href="/skills">查看技能树</a></p>'
  }
  if (tag === '</font>') return '</span>'
  if (tag.startsWith('<font ')) {
    const color = tag.match(/background:(#[a-f\d]{3,6})/i)?.[1]
    return color ? '<span class="signal" style="--signal:' + color + '">' : '<span class="signal">'
  }
  return escapeHtml(tag)
}
md.renderer.rules.html_inline = md.renderer.rules.html_block = legacyHtml

md.renderer.rules.fence = (tokens, index) => {
  const { content, info } = tokens[index]
  const language = info.trim().split(/\s+/)[0].toLowerCase()
  const highlighted = hljs.getLanguage(language)
    ? hljs.highlight(content, { language, ignoreIllegals: true }).value
    : escapeHtml(content)
  return '<div class="code-block"><div class="bar">' + escapeHtml(language.toUpperCase()) +
    '<button type="button" class="copy" aria-live="polite">复制代码</button></div>' +
    '<pre tabindex="0"><code>' + highlighted + '</code></pre></div>'
}

// Only posts with display math opt into dollar delimiters. Shell examples keep literal variables.
const math = new MarkdownIt({ html: true, linkify: true }).use(markdownItMath)
Object.assign(math.renderer.rules, md.renderer.rules)

export function renderPost(source) {
  return (/^\s*\$\$/m.test(source) ? math : md).render(source)
}
