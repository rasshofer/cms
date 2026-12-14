import { dirname, relative } from 'node:path';
import type { TemplateProps } from 'cms/react';
import { Layout } from './components/layout';
import { Markup } from './components/markup';
import { markdown } from './lib/markdown';

const repository = 'https://github.com/rasshofer/cms';

export default function Doc({ page, site, shortcodes }: TemplateProps<'doc'>) {
  const { base, paths } = site.config();
  const docs = page.genesis.children.filter((doc) => doc.visible);
  const index = docs.findIndex((doc) => doc.url === page.url);
  const previous = docs[index - 1];
  const next = docs[index + 1];
  const { html, headings } = markdown(shortcodes(page.text), base);
  // Virtual pages have no file
  const source =
    page.file && relative(dirname(dirname(paths.content)), page.file);

  return (
    <Layout
      site={site}
      title={`${page.title} – CMS`}
      description={page.description}
      current={page.url}
    >
      <div className="docs">
        <aside className="docs__sidebar sidebar">
          <details className="sidebar__menu" open>
            <summary className="sidebar__summary">{page.title}</summary>
            <nav className="sidebar__nav" aria-label="Documentation">
              {docs.map((doc) => (
                <a
                  key={doc.url}
                  className={
                    doc.url === page.url
                      ? 'sidebar__link sidebar__link--active'
                      : 'sidebar__link'
                  }
                  href={doc.url}
                  aria-current={doc.url === page.url ? 'page' : undefined}
                >
                  {doc.title}
                </a>
              ))}
            </nav>
          </details>
        </aside>

        <main className="docs__article article">
          <header className="article__header">
            <h1 className="article__title">{page.title}</h1>
            <p className="article__lead">{page.description}</p>
          </header>
          <Markup className="prose" html={html} />

          <nav className="pager" aria-label="Pages">
            {previous ? (
              <a className="pager__link" href={previous.url}>
                <span className="pager__label">Previous</span>
                {previous.title}
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a className="pager__link pager__link--next" href={next.url}>
                <span className="pager__label">Next</span>
                {next.title}
              </a>
            ) : null}
          </nav>
          {source ? (
            <a
              className="article__edit"
              href={`${repository}/edit/master/${source}`}
            >
              Edit this page on GitHub
            </a>
          ) : null}
        </main>

        {headings.length > 1 ? (
          <aside className="docs__toc toc">
            <p className="toc__title">On this page</p>
            <nav className="toc__nav" aria-label="On this page">
              {headings.map((heading) => (
                <a
                  key={heading.id}
                  className="toc__link"
                  href={`#${heading.id}`}
                >
                  {heading.text}
                </a>
              ))}
            </nav>
          </aside>
        ) : null}
      </div>
    </Layout>
  );
}
