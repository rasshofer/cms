Title: Media

-----

Description: Images, videos, sounds, and documents next to your content.

-----

Text:

Files next to a page’s content file are attached to that page as images, videos, sounds, or documents, depending on their extension (see the [`extensions` options](/configuration#extensions-images)). They are copied to the page’s output folder, and templates can access them via `images`, `videos`, `sounds`, `documents`, or `files` (all of them).

(figure: files.png width: 215 alt: A page folder with a content file and numbered images)

Number prefixes sort files the same way they sort pages, and they are stripped from published file names as well: `1-cover.jpg` is published as `cover.jpg`.

## Fields for files

To give a file fields of its own, such as a caption or a credit, add a content file named after the full file name plus the content file extension, e.g. `1-cover.jpg.md` next to `1-cover.jpg`. It uses the same format as page content files:

(example: harbor.jpg.txt)

Its fields are added to the file object, so a template can show the caption via `images[0].caption`.
