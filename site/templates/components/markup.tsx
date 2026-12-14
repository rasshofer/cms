import { createElement, type HTMLAttributes } from 'react';

// Outputs HTML rendered by this site itself (Markdown, highlighted code)
export const Markup = ({
  html,
  as = 'div',
  ...props
}: HTMLAttributes<HTMLElement> & { html: string; as?: string }) =>
  createElement(as, { ...props, dangerouslySetInnerHTML: { __html: html } });
