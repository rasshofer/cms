import type { ReactNode } from 'react';
import type { Cms } from '../../../cms.js';

export const Layout = ({
  title,
  site,
  children,
}: {
  title: string;
  site: Cms;
  children: ReactNode;
}) => (
  <html lang="en">
    <head>
      <title>{title}</title>
    </head>
    <body>
      <img src="/logo.svg" alt="Logo" />
      <nav>
        {site
          .get()
          ?.children.filter((page) => page.visible)
          .map((page) => (
            <a key={page.url} href={page.url}>
              {page.title as string}
            </a>
          ))}
      </nav>
      <main>{children}</main>
    </body>
  </html>
);
