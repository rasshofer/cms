import { statSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, type Plugin } from 'esbuild';
import {
  createContext,
  createElement,
  useContext,
  type ComponentType,
  type Context,
  type HTMLAttributes,
  type ReactElement,
} from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  templateContext,
  type Cms,
  type Page,
  type TemplateName,
  type TemplatePage,
} from './cms.js';
import type { Options, TemplateContext } from './lib/types.js';

export type TemplateProps<Name extends TemplateName = TemplateName> = {
  page: TemplatePage<Name>;
  site: Cms;
  /** Expands shortcodes, using `page` (or the given page) as context */
  shortcodes: (input: string, context?: Page) => string;
};

export type ReactOptions = {
  /** Prepended to templates rendering an `<html>` element */
  doctype?: string;
};

// Provided to every template; `chunks` collects the HTML of `Shortcodes`,
// which is inserted after rendering (React can't output HTML without an
// element around it)
type Rendering = { template: TemplateContext; chunks: string[] };

// Shared via a global symbol, so copies of this module (e.g. bundled into a
// template) use the same context
const contextKey = Symbol.for('cms.react.context');
const RenderingContext: Context<Rendering | null> = ((
  globalThis as Record<symbol, unknown>
)[contextKey] ??= createContext<Rendering | null>(
  null,
)) as Context<Rendering | null>;

const placeholder = 'cms-shortcodes';

type Compiled = {
  // Files the template consists of (including imported components) and their
  // modification times when compiling
  inputs: Map<string, number>;
  component: Promise<ComponentType<TemplateProps>>;
};

const isStale = ({ inputs }: Compiled): boolean =>
  [...inputs].some(([file, mtime]) => {
    try {
      return statSync(file).mtimeMs !== mtime;
    } catch {
      return true;
    }
  });

// Packages are imported via absolute file URLs, as the compiled module is
// imported from a `data:` URL, which can't resolve package names
const resolvePackages: Plugin = {
  name: 'resolve-packages',
  setup(esbuild) {
    esbuild.onResolve({ filter: /^[^./]/ }, async (args) => {
      if (isBuiltin(args.path)) {
        return { external: true };
      }
      if (args.pluginData === resolvePackages) {
        return undefined;
      }

      const result = await esbuild.resolve(args.path, {
        kind: args.kind,
        importer: args.importer,
        resolveDir: args.resolveDir,
        pluginData: resolvePackages,
      });

      return result.errors.length
        ? { errors: result.errors }
        : { path: pathToFileURL(result.path).href, external: true };
    });
  },
};

const compile = async (file: string): Promise<Compiled> => {
  const result = await build({
    entryPoints: [file],
    bundle: true,
    write: false,
    metafile: true,
    format: 'esm',
    platform: 'node',
    jsx: 'automatic',
    sourcemap: 'inline',
    logLevel: 'silent',
    plugins: [resolvePackages],
  });

  // Paths in the metafile are relative to the working directory
  const inputs = new Map(
    Object.keys(result.metafile.inputs).map((input) => {
      const path = resolve(input);
      return [path, statSync(path).mtimeMs];
    }),
  );
  const [output] = result.outputFiles;
  // Node.js caches modules by URL, so changed code is a new module
  const url = `data:text/javascript;base64,${Buffer.from(output!.contents).toString('base64')}`;

  return {
    inputs,
    component: import(url).then((module) => {
      if (typeof module.default !== 'function') {
        throw new Error(`Missing default export of a component: ${file}`);
      }
      return module.default;
    }),
  };
};

// Compiled templates are imported from `data:` URLs, which would make stack
// traces unreadable
const withFile = (error: unknown, file: string): unknown => {
  if (error instanceof Error && error.stack) {
    error.stack = error.stack.replace(
      /data:text\/javascript;base64,[\w+/=]+/g,
      file,
    );
  }
  return error;
};

/** Renders `.tsx` (or `.jsx`) templates with React (as static HTML) */
export const react = ({
  doctype = '<!doctype html>',
}: ReactOptions = {}): Options['template'] => {
  const cache = new Map<string, Promise<Compiled>>();

  const load = async (file: string) => {
    const cached = cache.get(file);
    if (cached && !isStale(await cached)) {
      return (await cached).component;
    }

    const compiled = compile(file);
    cache.set(file, compiled);
    // Retry failed compilations next time
    compiled.catch(() => cache.delete(file));

    return (await compiled).component;
  };

  return async (file, data) => {
    const context = data[templateContext];
    if (!context) {
      throw new Error('Missing template context (render via cms)');
    }

    const { page, site, shortcodes } = context;
    const rendering: Rendering = { template: context, chunks: [] };
    let html: string;
    try {
      const component = await load(file);
      html = renderToStaticMarkup(
        createElement(
          RenderingContext.Provider,
          { value: rendering },
          createElement(component, {
            page: page as TemplatePage<TemplateName>,
            site,
            shortcodes,
          }),
        ),
      );
    } catch (error) {
      throw withFile(error, file);
    }

    html = html.replace(
      new RegExp(`<${placeholder} data-index="(\\d+)"></${placeholder}>`, 'g'),
      (_, index: string) => rendering.chunks[Number(index)] ?? '',
    );

    return html.startsWith('<html') ? `${doctype}${html}` : html;
  };
};

export type ShortcodesProps = {
  /** Content with shortcodes, e.g. a field of the page */
  text: string;
  /** Page passed to shortcode handlers (default: the page being rendered) */
  context?: Page;
};

/**
 * Outputs content with its shortcodes expanded, without any element around it
 * (the content itself is output as it is, like in other template engines)
 */
export const Shortcodes = ({
  text,
  context,
}: ShortcodesProps): ReactElement => {
  const rendering = useContext(RenderingContext);
  if (!rendering) {
    throw new Error('Shortcodes can only be used in templates rendered by cms');
  }

  const index =
    rendering.chunks.push(rendering.template.shortcodes(text, context)) - 1;

  return createElement(placeholder, { 'data-index': String(index) });
};

/** @deprecated Use `Shortcodes` for content (to be removed in 3.0.0) */
export type HtmlProps = HTMLAttributes<HTMLElement> & {
  html: string;
  as?: string;
};

/** @deprecated Use `Shortcodes` for content (to be removed in 3.0.0) */
export const Html = ({ html, as = 'div', ...props }: HtmlProps): ReactElement =>
  createElement(as, { ...props, dangerouslySetInnerHTML: { __html: html } });
