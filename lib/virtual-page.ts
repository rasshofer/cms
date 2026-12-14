import { Page } from './page.js';
import type { Options, VirtualPageProperties } from './types.js';

export class VirtualPage extends Page {
  constructor(
    properties: VirtualPageProperties,
    options: Options,
    parent: Page,
  ) {
    super(undefined, options, parent);

    this.index = properties.index ?? 0;
    this.identifier = properties.identifier;
    this.template = properties.template;

    this.setupGlobals(options);

    this.addVirtualPage = (props) => {
      const page = new VirtualPage(props, options, this);
      this.children.push(page);
      this.children.sort((a, b) => a.index - b.index);
      return page;
    };

    Object.assign(this, properties);
  }
}
