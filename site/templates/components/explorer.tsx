// Shows how folders and files turn into pages

type Entry = {
  name: string;
  folder?: boolean;
  open?: boolean;
};

const columns: { path: string; entries: Entry[] }[] = [
  {
    path: 'content',
    entries: [
      { name: '1-blog', folder: true, open: true },
      { name: '2-about', folder: true },
      { name: 'imprint', folder: true },
      { name: 'home.md' },
    ],
  },
  {
    path: '1-blog',
    entries: [
      { name: '1-hello-world', folder: true, open: true },
      { name: '2-second-post', folder: true },
      { name: 'blog.md' },
    ],
  },
  {
    path: '1-hello-world',
    entries: [
      { name: '1-cover.jpg' },
      { name: '1-cover.jpg.md' },
      { name: 'post.md', open: true },
    ],
  },
];

const pages = [
  { url: '/', template: 'home', visible: false },
  { url: '/blog', template: 'blog', visible: true },
  { url: '/blog/hello-world', template: 'post', visible: true, open: true },
  { url: '/blog/second-post', template: 'post', visible: true },
  { url: '/about', template: 'page', visible: true },
  { url: '/imprint', template: 'page', visible: false },
];

const Icon = ({ folder }: { folder?: boolean }) =>
  folder ? (
    <svg className="explorer__icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M1.5 4.5v8a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1H8L6.5 3.5h-4a1 1 0 0 0-1 1Z" />
    </svg>
  ) : (
    <svg className="explorer__icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.5 1.5h6l3 3v9a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z" />
      <path d="M9.5 1.5v3h3" />
    </svg>
  );

export const Explorer = () => (
  <div className="explorer">
    <div className="explorer__columns">
      {columns.map(({ path, entries }) => (
        <div className="explorer__column" key={path}>
          <div className="explorer__path">{path}/</div>
          <ul className="explorer__list">
            {entries.map(({ name, folder, open }) => (
              <li
                key={name}
                className={
                  open
                    ? 'explorer__item explorer__item--open'
                    : 'explorer__item'
                }
              >
                <Icon folder={folder} />
                {name}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
    <div className="explorer__pages">
      <div className="explorer__path">Pages</div>
      <ul className="explorer__list">
        {pages.map(({ url, template, visible, open }) => (
          <li
            key={url}
            className={
              open ? 'explorer__item explorer__item--open' : 'explorer__item'
            }
          >
            <span className="explorer__url">{url}</span>
            <span className="explorer__template">{template}</span>
            <span
              className={
                visible
                  ? 'explorer__badge explorer__badge--visible'
                  : 'explorer__badge'
              }
            >
              {visible ? 'visible' : 'invisible'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  </div>
);
