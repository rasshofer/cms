import type { ReactNode } from 'react';
import type { Cms } from 'cms';
import { version } from '../../../package.json';

const github = 'https://github.com/rasshofer/cms';

// Copies code blocks and the install command, collapses the docs menu on
// small screens
const script = `if (matchMedia('(max-width: 860px)').matches) {
  document.querySelector('.sidebar__menu')?.removeAttribute('open');
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-copy]');
  if (!button) return;
  navigator.clipboard.writeText(button.dataset.copy).then(() => {
    const label = button.textContent;
    button.textContent = 'Copied';
    setTimeout(() => (button.textContent = label), 1500);
  });
});`;

export const Layout = ({
  site,
  title,
  description,
  current,
  children,
}: {
  site: Cms;
  title: string;
  description: string;
  current?: string;
  children: ReactNode;
}) => {
  const { base } = site.config();
  const docs = site.page('/').children.filter((page) => page.visible);

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <link
          rel="icon"
          href={`${base}/images/favicon.svg`}
          type="image/svg+xml"
        />
        <link
          rel="preload"
          href={`${base}/fonts/funnel-display-regular.woff2`}
          as="font"
          type="font/woff2"
          crossOrigin=""
        />
        <link rel="stylesheet" href={`${base}/css/style.css`} />
      </head>
      <body>
        <header className="header">
          <div className="header__inner">
            <a className="logo" href={`${base}/`}>
              <svg
                className="logo__mark"
                viewBox="0 0 32 32"
                aria-hidden="true"
              >
                <rect width="32" height="32" rx="7" />
                <path d="M9 11h14M9 16h14M9 21h9" />
              </svg>
              CMS
              <span className="logo__version">v{version}</span>
            </a>
            <nav className="header__nav">
              <a
                className={
                  current ? 'header__link header__link--active' : 'header__link'
                }
                href={docs[0]?.url}
                aria-current={current ? 'page' : undefined}
              >
                Docs
              </a>
              <a className="header__link" href={`${github}#readme`}>
                GitHub
              </a>
              <a
                className="header__link"
                href="https://www.npmjs.com/package/cms"
              >
                npm
              </a>
            </nav>
          </div>
        </header>
        {children}
        <footer className="footer">
          <div className="footer__inner">
            <p className="footer__text">
              MIT licensed. Built with CMS itself from{' '}
              <a className="footer__link" href={`${github}/tree/master/site`}>
                plain text files
              </a>
              .
            </p>
            <p className="footer__text">
              © {new Date().getFullYear()}{' '}
              <a className="footer__link" href="https://thomasrasshofer.com/">
                Thomas Rasshofer
              </a>
            </p>
          </div>
        </footer>
        <script dangerouslySetInnerHTML={{ __html: script }} />
      </body>
    </html>
  );
};
