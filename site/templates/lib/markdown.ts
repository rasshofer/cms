import { Marked } from 'marked';
import { createHighlighter } from 'shiki';

export type Heading = { id: string; text: string };

export type ListItem = {
  title: string;
  /** HTML of the text after the title */
  text: string;
  /** Trailing link of the item, if any */
  link?: { href: string; label: string };
};

const highlighter = await createHighlighter({
  themes: ['github-light', 'github-dark'],
  langs: ['js', 'ts', 'tsx', 'shell', 'md', 'html', 'json'],
});

export const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/<[^>]+>|&[a-z]+;/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const escape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Languages without a grammar of their own
const aliases: Record<string, string> = { ejs: 'html', tpl: 'html' };

/** Highlights code, using `className` for the `<pre>` element */
export const highlight = (
  code: string,
  lang = 'plain',
  className = 'code__pre',
): string => {
  const resolved = aliases[lang] ?? lang;

  return highlighter.codeToHtml(code, {
    lang: highlighter.getLoadedLanguages().includes(resolved)
      ? resolved
      : 'plain',
    themes: { light: 'github-light', dark: 'github-dark' },
    defaultColor: false,
    transformers: [
      {
        pre(node) {
          this.addClassToHast(node, className);
        },
      },
    ],
  });
};

export const codeBlock = (code: string, lang?: string): string =>
  `<div class="code">${highlight(code, lang)}<button class="code__copy" type="button" data-copy="${escape(code).replace(/"/g, '&quot;')}" aria-label="Copy code">Copy</button></div>`;

const url = (href: string, base: string): string =>
  href.startsWith('/') ? `${base}${href}` : href;

const createMarked = (base: string, headings: Heading[] = []) =>
  new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const id = slugify(html);
        if (depth === 2) {
          headings.push({ id, text: html.replace(/<[^>]+>/g, '') });
        }
        return `<h${depth} id="${id}"><a href="#${id}">${html}</a></h${depth}>\n`;
      },
      code({ text, lang }) {
        return codeBlock(text, lang);
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const external = /^https?:/.test(href)
          ? ' target="_blank" rel="noreferrer"'
          : '';
        return `<a href="${url(href, base)}"${title ? ` title="${title}"` : ''}${external}>${text}</a>`;
      },
    },
  });

/** Renders Markdown, returns the HTML and its second-level headings */
export const markdown = (
  input: string,
  base: string,
): { html: string; headings: Heading[] } => {
  const headings: Heading[] = [];
  const html = createMarked(base, headings).parse(input, { async: false });

  return { html, headings };
};

/**
 * Parses a list of `- **Title.** Text [Link](/url)` items (the trailing link
 * is optional)
 */
export const listItems = (input: string, base: string): ListItem[] => {
  const marked = createMarked(base);

  return input
    .split('\n')
    .map((line) =>
      /^- \*\*(.+?)\*\*\s*(.*?)(?:\s*\[([^\]]+)\]\((\/[^)]*)\))?$/.exec(
        line.trim(),
      ),
    )
    .filter((match) => match !== null)
    .map(([, title = '', text = '', label, href]) => ({
      title,
      text: marked.parseInline(text, { async: false }),
      link: label && href ? { href: url(href, base), label } : undefined,
    }));
};
