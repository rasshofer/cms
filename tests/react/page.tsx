import type { TemplateProps } from '../../react.js';

// Fragment without an `<html>` element (no doctype)
export default function Page({ page }: TemplateProps) {
  return (
    <>
      <h1>{page.title as string}</h1>
      <p>{`<${page.get('text', 'No text')}>`}</p>
      {page.images.map((image) => (
        <img
          key={image.url}
          src={image.url}
          width={image.width}
          height={image.height}
          alt=""
        />
      ))}
    </>
  );
}
