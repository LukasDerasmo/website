import { formatDate, posts, type Post } from '../posts'
import { postPath } from '../routes'
import { ExternalLink, Link } from './Link'
import { pad2 } from './primitives'
import { BackKey } from './WindowChrome'

/** The Writing card's list: one row per published post, newest first, styled like the Projects rows. */
export function WritingList() {
  if (posts.length === 0) {
    return <p className="px-5 py-6 text-[15px] text-zinc-600">No posts published yet.</p>
  }
  return (
    <ol>
      {posts.map((p, i) => (
        <li key={p.slug} className={i > 0 ? 'groove' : ''}>
          <Link
            to={postPath(p.slug)}
            className="group grid w-full grid-cols-[28px_1fr_14px] items-start gap-3 px-5 py-3.5 text-left hover:bg-white/50 md:grid-cols-[28px_1fr_auto_14px]"
          >
            <span className="quiet-num pt-[2px] text-[13px] tnum">{pad2(i + 1)}</span>
            <span className="min-w-0">
              <span className="letterpress block text-[16px] font-bold leading-snug text-zinc-900">
                {p.title}
                {p.draft && <span className="ml-2 align-middle text-[11px] font-medium text-accent">Draft</span>}
              </span>
              <span className="block text-[13px] leading-snug text-zinc-600">{p.summary}</span>
              <time dateTime={p.date} className="mt-0.5 block text-[12px] text-zinc-500 tnum md:hidden">
                {formatDate(p.date)}
              </time>
            </span>
            <time dateTime={p.date} className="hidden pt-[3px] text-right text-[12px] text-zinc-500 tnum md:block">
              {formatDate(p.date)}
            </time>
            <svg viewBox="0 0 10 10" aria-hidden className="mt-[6px] size-2.5 text-zinc-500">
              <path d="M3.5 1.5 7 5 3.5 8.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </li>
      ))}
    </ol>
  )
}

/** One post on its own page. The body is HTML made from the post's Markdown at build time. */
export function PostView({ post }: { post: Post }) {
  return (
    <article>
      <div className="bevel-strip sticky top-0 z-10 flex h-11 items-center gap-3 px-4 lg:hidden">
        <BackKey to="writing" />
      </div>

      <header className="px-5 pb-6 pt-6 lg:px-8 lg:pt-8">
        <p className="caption">
          <Link to="/writing/" className="hit underline decoration-zinc-400/60 underline-offset-4 hover:decoration-zinc-900">
            Writing
          </Link>
          {post.draft && <span className="ml-2 font-medium text-accent">Draft, not published</span>}
        </p>
        <h1 tabIndex={-1} className="mt-3 max-w-[24ch] text-[32px] font-bold leading-[1.05] tracking-[-0.015em] text-zinc-900 outline-none [overflow-wrap:anywhere] sm:text-[44px]">
          {post.title}
        </h1>
        <p className="mt-3 max-w-[60ch] text-[17px] leading-snug text-zinc-700">{post.summary}</p>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-zinc-600">
          <time dateTime={post.date} className="tnum">
            {formatDate(post.date)}
          </time>
          {post.tags.length > 0 && <span>{post.tags.join(' · ')}</span>}
        </p>
        {post.pdf && (
          <p className="mt-4">
            <ExternalLink href={post.pdf} className="btn-ink inline-flex h-11 items-center rounded-[6px] px-4 text-[14px] font-medium lg:h-10">
              Download PDF
            </ExternalLink>
          </p>
        )}
      </header>

      <div className="px-4 pb-6 lg:px-8">
        <div className="faceplate overflow-clip">
          <div className="post-body max-w-[72ch] px-5 py-6 sm:px-8 sm:py-8" dangerouslySetInnerHTML={{ __html: post.html }} />
        </div>
        <p className="mt-6 px-1">
          <Link to="/writing/" className="hit text-[14px] text-zinc-700 underline decoration-zinc-400/60 underline-offset-4 hover:decoration-zinc-900">
            ← All writing
          </Link>
        </p>
      </div>
    </article>
  )
}

export function NotFound() {
  return (
    <div className="px-5 pb-10 pt-8 lg:px-8 lg:pt-10">
      <h1 tabIndex={-1} className="text-[44px] font-bold leading-[0.95] tracking-[-0.02em] text-zinc-900 outline-none">
        Page not found
      </h1>
      <p className="mt-4 max-w-[40ch] text-[17px] leading-snug text-zinc-700">There’s nothing at this address.</p>
      <p className="mt-6">
        <Link to="/" className="btn-ink inline-flex h-11 items-center rounded-[6px] px-5 text-[15px] font-medium">
          Go to the home page
        </Link>
      </p>
    </div>
  )
}
