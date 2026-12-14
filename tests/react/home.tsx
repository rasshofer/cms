import { Html, type TemplateProps } from '../../react.js';
import { Layout } from './components/layout.js';

export default function Home({ page, site, shortcodes }: TemplateProps) {
  return (
    <Layout title={page.title as string} site={site}>
      <h1>{page.title as string}</h1>
      <Html as="p" className="text" html={shortcodes(page.text as string)} />
    </Layout>
  );
}
