Title: Shortcodes

-----

Description: Reusable snippets inside your content.

-----

Text:

Shortcodes are placeholders in your content that are replaced with HTML while rendering, so content files stay readable while your own functions take care of the markup. This one embeds a YouTube video, for example:

```plain
(youtube: jNQXAC9IVRw width: 480 height: 360)
```

Each shortcode name maps to a handler function, which is called for every occurrence and returns the HTML that replaces it.

```js
const shortcodes = {
  youtube: (attrs) => {
    return `<iframe src="https://www.youtube.com/embed/${attrs.youtube}"${attrs.width ? ` width="${attrs.width}"` : ''}${attrs.height ? ` height="${attrs.height}"` : ''}></iframe>`;
  },
};
```

In addition, the page object of the current page (which includes/invokes the shortcode) gets passed into the shortcode handler function as its (optional) second parameter. This allows shortcodes to interact with the page context.

```js
const shortcodes = {
  photo: (attrs, page) => {
    const photo = page.images.find((item) => item.identifier === attrs.photo);

    if (photo) {
      return `
        <figure>
          <img src="${photo.url}" alt="${photo.title}">
          ${photo.caption ? `<figcaption>${photo.caption}</figcaption>` : ''}
        </figure>
      `;
    }

    return '';
  },
};
```
