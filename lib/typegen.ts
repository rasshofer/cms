import type { Page } from './page.js';

// Properties set by cms itself (everything else is a field from a content
// file or a virtual page)
const pageProperties = new Set([
  'file',
  'index',
  'visible',
  'invisible',
  'identifier',
  'url',
  'output',
  'template',
  'parent',
  'genesis',
  'children',
  'hasChildren',
  'files',
  'hasFiles',
  'images',
  'hasImages',
  'videos',
  'hasVideos',
  'sounds',
  'hasSounds',
  'documents',
  'hasDocuments',
  'basepath',
  'has',
  'get',
  'findPageByUrl',
  'addVirtualPage',
]);

const fileProperties = new Set([
  'file',
  'index',
  'visible',
  'invisible',
  'identifier',
  'url',
  'output',
  'width',
  'height',
]);

type Fields = Map<string, { types: Set<string>; optional: boolean }>;

type Entry = {
  templates: Set<string>;
  fields: Fields;
  media: Fields;
  parents: Set<string>;
  children: Set<string>;
};

export const pageKey = (page: Page): string => `/${page.identifier}`;

const typeOf = (value: unknown): string => {
  switch (typeof value) {
    case 'string':
    case 'number':
    case 'boolean':
      return typeof value;
    default:
      return 'unknown';
  }
};

const collectFields = (
  objects: object[],
  ignore: Set<string>,
  optional: boolean,
): Fields => {
  const fields: Fields = new Map();

  objects.forEach((object) => {
    Object.entries(object).forEach(([key, value]) => {
      if (ignore.has(key)) {
        return;
      }
      const field = fields.get(key) ?? { types: new Set(), optional };
      field.types.add(typeOf(value));
      fields.set(key, field);
    });
  });

  // Fields missing in some of the objects are optional
  fields.forEach((field, key) => {
    if (!objects.every((object) => Object.hasOwn(object, key))) {
      field.optional = true;
    }
  });

  return fields;
};

const mergeEntries = (entries: Entry[]): Entry => {
  const merged: Entry = {
    templates: new Set(),
    fields: new Map(),
    media: new Map(),
    parents: new Set(),
    children: new Set(),
  };

  entries.forEach((entry) => {
    entry.templates.forEach((template) => merged.templates.add(template));
    entry.parents.forEach((parent) => merged.parents.add(parent));
    entry.children.forEach((child) => merged.children.add(child));
    (['fields', 'media'] as const).forEach((kind) => {
      entry[kind].forEach((field, key) => {
        const existing = merged[kind].get(key);
        merged[kind].set(key, {
          types: new Set([...(existing?.types ?? []), ...field.types]),
          optional: (existing?.optional ?? false) || field.optional,
        });
      });
    });
  });

  (['fields', 'media'] as const).forEach((kind) => {
    merged[kind].forEach((field, key) => {
      if (!entries.every((entry) => entry[kind].has(key))) {
        field.optional = true;
      }
    });
  });

  return merged;
};

const union = (values: Iterable<string>, quote = true): string => {
  const sorted = [...values].sort();
  return sorted.length
    ? sorted.map((value) => (quote ? JSON.stringify(value) : value)).join(' | ')
    : 'never';
};

const printFields = (fields: Fields, indent: string): string => {
  if (!fields.size) {
    return 'Record<never, never>';
  }

  const lines = [...fields.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(
      ([key, field]) =>
        `${indent}  ${JSON.stringify(key)}${field.optional ? '?' : ''}: ${union(field.types, false)};`,
    );

  return `{\n${lines.join('\n')}\n${indent}}`;
};

const printEntry = (entry: Entry, indent: string): string =>
  [
    '{',
    `${indent}  template: ${union(entry.templates)};`,
    `${indent}  fields: ${printFields(entry.fields, `${indent}  `)};`,
    `${indent}  media: ${printFields(entry.media, `${indent}  `)};`,
    `${indent}  parent: ${entry.parents.size ? union(entry.parents) : 'undefined'};`,
    `${indent}  children: ${union(entry.children)};`,
    `${indent}}`,
  ].join('\n');

const printMap = (entries: Map<string, Entry>): string =>
  [...entries.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(
      ([key, entry]) =>
        `      ${JSON.stringify(key)}: ${printEntry(entry, '      ')};`,
    )
    .join('\n');

export const generateTypes = (genesis: Page): string => {
  const pages = new Map<string, Entry>();
  const templates = new Map<string, Entry[]>();

  const walk = (page: Page) => {
    const entry: Entry = {
      templates: new Set([page.template]),
      fields: collectFields([page], pageProperties, false),
      media: collectFields(page.files, fileProperties, true),
      parents: new Set(page.parent ? [pageKey(page.parent)] : []),
      children: new Set(page.children.map(pageKey)),
    };

    pages.set(pageKey(page), entry);
    templates.set(page.template, [
      ...(templates.get(page.template) ?? []),
      entry,
    ]);
    page.children.forEach(walk);
  };

  walk(genesis);

  const merged = new Map(
    [...templates.entries()].map(([template, entries]) => [
      template,
      mergeEntries(entries),
    ]),
  );

  return `// Generated by cms – do not edit
export {};

declare module 'cms' {
  interface Register {
    pages: {
${printMap(pages)}
    };
    templates: {
${printMap(merged)}
    };
  }
}
`;
};
