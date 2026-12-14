import { Shortcodes, type TemplateProps } from '../../react.js';
import { Layout } from './components/layout.js';

export default function Home({ page, site }: TemplateProps<'home'>) {
  return (
    <Layout title={page.title} site={site}>
      <h1>{page.title}</h1>
      <p className="text">
        <Shortcodes text={page.text} />
      </p>
    </Layout>
  );
}
