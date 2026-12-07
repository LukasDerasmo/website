import { posts, type Post } from 'virtual:posts'
import { cards } from '../library'
import { longDate } from '../routes'
import { Cover } from './Cover'
import { BackBar, External, Link } from './Link'
import { pad2 } from './primitives'

/** The Writing section: published posts, newest first, laid out like the Projects rows. */
export function PostList() {
  if (posts.length === 0) {
    return <p className="px-5 py-6 text-[15px] text-zinc-600">Nothing published yet.</p>
  }
  return (
    <ol>
      {posts.map((p, i) => (
        <li key={p.slug} className={i > 0 ? 'groove' : ''}>
          <Link
            to={`/writing/${p.slug}/`}
            className="grid w-full grid-cols-[28px_1fr] items-start gap-3 px-5 py-3.5 text-left hover:bg-white/50 md:grid-cols-[28px_1fr_auto]"
          >
            <span aria-hidden className="pt-[2px] text-[13px] text-num tnum">
              {pad2(i + 1)}
            </span>
            <span className="min-w-0">
              <span className="letterpress block text-[16px] font-bold leading-snug text-zinc-900">
                {p.title}
                {p.draft && <span className="ml-2 align-middle text-[12px] font-medium text-accent">Draft</span>}
              </span>
              <span className="block text-[13px] leading-snug text-zinc-600">{p.summary}</span>
              <time dateTime={p.date} className="mt-0.5 block text-[12px] text-zinc-500 tnum md:hidden">
                {longDate(p.date)}
              </time>
            </span>
            <time dateTime={p.date} className="hidden pt-[3px] text-right text-[12px] text-zinc-500 tnum md:block">
              {longDate(p.date)}
            </time>
          </Link>
        </li>
      ))}
    </ol>
  )
}

const writingIndex = cards.findIndex((c) => c.id === 'writing')

/** One post on its own page: title, date, the text set for reading, and a way back to the list. */
export function PostView({ post }: { post: Post }) {
  return (
    <article>
      <BackBar to="/writing/" label="Writing" />

      <header className="grid grid-cols-[64px_1fr] items-end gap-4 px-5 pb-6 pt-6 sm:grid-cols-[120px_1fr] sm:gap-7 lg:px-8 lg:pt-8">
        <Cover card={cards[writingIndex]} index={writingIndex} shape="sm" />
        <div className="min-w-0 sm:pb-1">
          <p className="text-[13px] text-zinc-600">
            <Link to="/writing/" className="underline decoration-zinc-400/70 underline-offset-4 hover:decoration-zinc-900">
              Writing
            </Link>
            <span aria-hidden> / </span>
            <time dateTime={post.date} className="tnum">
              {longDate(post.date)}
            </time>
            {post.draft && <span className="ml-2 font-medium text-accent">Draft</span>}
          </p>
          <h1 className="mt-2 text-[28px] font-bold leading-[1.05] tracking-[-0.015em] text-zinc-900 [overflow-wrap:anywhere] sm:text-[40px]">{post.title}</h1>
        </div>
      </header>

      <div className="px-4 pb-10 lg:px-8">
        <div className="faceplate px-5 py-6 sm:px-8 sm:py-8">
          <div className="prose-post max-w-[68ch]" dangerouslySetInnerHTML={{ __html: post.html }} />
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-edge pt-5 text-[14px]">
            {post.pdf && (
              <External href={post.pdf} className="hit key inline-flex h-8 items-center rounded-[6px] px-3 text-[13px]">
                Download PDF
              </External>
            )}
            <Link to="/writing/" className="hit key inline-flex h-8 items-center gap-1.5 rounded-[6px] pl-2 pr-3 text-[13px]">
              <svg viewBox="0 0 10 10" aria-hidden className="size-2.5">
                <path d="M6.5 1.5 3 5l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              All writing
            </Link>
            {post.tags.length > 0 && <p className="ml-auto text-[12px] text-zinc-500">{post.tags.join(', ')}</p>}
          </div>
        </div>
      </div>
    </article>
  )
}

/** Any address that isn't a page. */
export function NotFound() {
  return (
    <div className="px-5 pb-10 pt-10 lg:px-8">
      <h1 className="text-[32px] font-bold leading-none tracking-[-0.015em] text-zinc-900 sm:text-[44px]">Page not found</h1>
      <p className="mt-4 max-w-[48ch] text-[16px] leading-relaxed text-zinc-700">That page doesn’t exist. Everything on the site is one click from the home page.</p>
      <Link to="/" className="hit btn-ink mt-6 inline-flex h-10 items-center rounded-[6px] px-5 text-[15px] font-medium">
        Go to the home page
      </Link>
    </div>
  )
}
