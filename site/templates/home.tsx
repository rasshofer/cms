import type { TemplateProps } from 'cms/react';
import { Explorer } from './components/explorer';
import { Layout } from './components/layout';
import { Markup } from './components/markup';
import { highlight, listItems } from './lib/markdown';

const install = 'npm install cms';

const example = [
  {
    file: 'content/1-blog/1-hello-world/post.md',
    lang: 'md',
    code: `Title: Hello world
-----
Published At: 2026-12-14
-----
Text: Written in a plain text file.`,
  },
  {
    file: 'templates/post.tpl',
    lang: 'ejs',
    code: `<article>
  <h1><%- title %></h1>
  <time><%- publishedAt %></time>
  <p><%- text %></p>
</article>`,
  },
  {
    file: 'output/blog/hello-world/index.html',
    lang: 'html',
    code: `<article>
  <h1>Hello world</h1>
  <time>2026-12-14</time>
  <p>Written in a plain text file.</p>
</article>`,
  },
];

export default function Home({ page, site }: TemplateProps<'home'>) {
  const { base } = site.config();
  const [first] = page.children.filter((child) => child.visible);

  return (
    <Layout site={site} title={page.title} description={page.description}>
      <main className="home">
        <section className="hero">
          <h1 className="hero__title">{page.headline}</h1>
          <p className="hero__lead">{page.lead}</p>
          <div className="hero__actions">
            <a className="button button--primary" href={first?.url}>
              Get started
            </a>
            <button
              className="button button--code"
              type="button"
              data-copy={install}
              aria-label="Copy install command"
            >
              <span className="button__prompt">$</span> {install}
            </button>
          </div>
        </section>

        <section className="section">
          <header className="section__header">
            <h2 className="section__title">Your folders are your site.</h2>
            <p className="section__text">
              Every folder with a text file in it is a page. Numbers sort pages
              and make them visible in menus, and the text file’s name picks the
              template.
            </p>
          </header>
          <Explorer />
        </section>

        <section className="section">
          <header className="section__header">
            <h2 className="section__title">From text file to HTML.</h2>
            <p className="section__text">
              Each field of a content file is available in its template.
              Everything else is up to you.
            </p>
          </header>
          <ol className="example">
            {example.map(({ file, lang, code }, index) => (
              <li className="example__step" key={file}>
                <div className="example__file">
                  <span className="example__number">{index + 1}</span>
                  {file}
                </div>
                <Markup
                  className="example__code"
                  html={highlight(code, lang, 'example__pre')}
                />
              </li>
            ))}
          </ol>
        </section>

        <section className="section">
          <header className="section__header">
            <h2 className="section__title">
              Everything you need, nothing you don’t.
            </h2>
          </header>
          <ul className="features">
            {listItems(page.features, base).map(({ title, text, link }) => (
              <li className="features__item" key={title}>
                <h3 className="features__title">{title}</h3>
                <Markup as="p" className="features__text" html={text} />
                {link ? (
                  <a className="features__link" href={link.href}>
                    {link.label}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        <ul className="notes">
          {listItems(page.notes, base).map(({ title, text }) => (
            <li className="notes__item" key={title}>
              <h3 className="notes__title">{title}</h3>
              <Markup as="p" className="notes__text" html={text} />
            </li>
          ))}
        </ul>
      </main>
    </Layout>
  );
}
