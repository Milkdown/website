import clsx from 'clsx'
import { Link } from 'react-router'

import { clientOnly } from '@/components/client-only'
import { Button } from '@/components/home/Button'
import { InfoCard } from '@/components/home/InfoCard'
import { Liquid } from '@/components/liquid'
import Loading from '@/components/loading'
import { sponsorUrl } from '@/utils/links'
import { seo } from '@/utils/seo'

const gettingStarted = '/docs/guide/getting-started'
const playground = '/playground'
const aiGuide = '/docs/guide/ai-feature'
const agentBlog = '/blog/agent-sessions-in-milkdown'

const doc = `
# Like this one

> 足がすくんでしまっても
>
> 声が震えても
>
> お構いなし
>
> 心は置き去りのままで
>
> 加速していくビート
>
> まだ準備も出来ていないのに

Try it out by typing in here, or visiting the [online playground](/playground).
`

export const meta = () => seo()

const HomeEditor = clientOnly(
  () => import('@/components/home-editor'),
  <Loading />
)

const HomeAgentDemo = clientOnly(
  () => import('@/components/home-agent-demo'),
  <Loading />
)

const InfoCardData = [
  {
    emoji: '🔩',
    title: 'Plugin Driven',
    desc: 'Everything in Milkdown are plugins. Extend your editor with different types of plugins: syntax, theme, UI, etc.',
  },
  {
    emoji: '🤝',
    title: 'Collaborative',
    desc: 'With the support of Y.js, Milkdown can be used in real-time collaborative editing which can support multiple users editing on the same documentation.',
  },
  {
    emoji: '🤯',
    title: 'Headless',
    desc: 'Milkdown is headless and comes without any CSS. You can easily customize the editor to fit the style of your application.',
  },
  {
    emoji: '💡',
    title: 'Reliable',
    desc: 'Milkdown is built on top of some great libraries, such as ProseMirror, Y.js, and Remark, which means you can use their community and eco system to get help.',
  },
]

const aiPoints = [
  {
    icon: 'description',
    title: 'Markdown in, Markdown out',
    desc: 'People edit rich text. Models read and write the same Markdown. Nothing gets lost between them.',
  },
  {
    icon: 'build',
    title: 'Tools for agents',
    desc: 'An agent reads, searches and changes blocks of the document. It does not write the full document again.',
  },
  {
    icon: 'rule',
    title: 'You decide',
    desc: 'Each AI change shows as a diff. Accept it or reject it. Your app owns the model and the API key.',
  },
]

export default function Home() {
  return (
    <div>
      <Liquid>
        <div className="relative z-10 flex h-full w-full min-w-64 flex-col items-center justify-center">
          <h1
            className={clsx(
              'text-nord-neutral dark:text-nord-neutral-dark text-center text-4xl font-bold sm:text-6xl xl:text-7xl',
              'liquid-content liquid-delay-300 opacity-0'
            )}
          >
            Milkdown
          </h1>
          <p
            className={clsx(
              'text-nord-neutral dark:text-nord-neutral-dark text-center',
              'text-base sm:text-2xl',
              'mt-6 mb-11 sm:mt-10 sm:mb-10',
              'w-64 sm:w-full',
              'liquid-content liquid-delay-500 opacity-0'
            )}
          >
            A plugin driven framework to build WYSIWYG Markdown editor,
            <br className="hidden sm:inline" /> for humans and AI alike.
          </p>
          <div
            className={clsx(
              'flex flex-col gap-4 sm:flex-row sm:gap-10',
              'liquid-content liquid-delay-700 opacity-0'
            )}
          >
            <Link to={gettingStarted}>
              <Button primary text="Get Started" />
            </Link>
            <Link to={playground}>
              <Button text="Playground" />
            </Link>
          </div>
        </div>
      </Liquid>
      <div className="mx-8 mb-10 md:mx-24 md:mb-24 lg:mx-40 xl:mx-60 2xl:mx-auto 2xl:max-w-5xl">
        <div className="mt-10 md:mt-24">
          <HomeEditor value={doc.trim()} />
        </div>
        <div className="mt-10 grid grid-cols-1 gap-6 md:mt-20 md:grid-cols-2">
          {InfoCardData.map((data) => (
            <InfoCard
              key={data.title}
              emoji={data.emoji}
              title={data.title}
              desc={data.desc}
            />
          ))}
        </div>
        <section className="mt-16 md:mt-32">
          <div className="text-center">
            <h2 className="text-nord-neutral dark:text-nord-neutral-dark text-2xl font-bold md:text-4xl">
              Write with AI
            </h2>
            <p className="text-nord-neutral/[.87] dark:text-nord-neutral-dark/[.87] mx-auto mt-4 max-w-2xl md:text-lg">
              The Markdown that people edit is also the Markdown that models
              read and write. Let an AI suggest changes in the same editor, and
              keep the last word.
            </p>
          </div>
          <div className="mt-8 md:mt-12">
            <HomeAgentDemo />
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 md:mt-12 md:grid-cols-3">
            {aiPoints.map((point) => (
              <div
                key={point.title}
                className="text-nord-neutral/[.87] dark:text-nord-neutral-dark/[.87] text-center md:text-left"
              >
                <div className="flex items-center justify-center gap-2 font-bold md:justify-start">
                  <span className="material-symbols-outlined text-nord-primary">
                    {point.icon}
                  </span>
                  {point.title}
                </div>
                <p className="mt-2 text-sm font-light md:text-base">
                  {point.desc}
                </p>
              </div>
            ))}
          </div>
          <p className="text-nord-neutral/[.7] dark:text-nord-neutral-dark/[.7] mt-8 text-center text-sm">
            Learn more in the{' '}
            <Link className="text-nord-primary underline" to={aiGuide}>
              AI Feature guide
            </Link>{' '}
            and{' '}
            <Link className="text-nord-primary underline" to={agentBlog}>
              Agent Sessions in Milkdown
            </Link>
            .
          </p>
        </section>
        <section className="dark:bg-nord3 mt-16 flex flex-col items-center rounded-2xl bg-gray-50 px-6 py-8 text-center md:mt-32 md:px-10 md:py-12">
          <h2 className="text-nord-neutral dark:text-nord-neutral-dark text-2xl font-bold md:text-4xl">
            Support Milkdown
          </h2>
          <p className="text-nord-neutral/[.87] dark:text-nord-neutral-dark/[.87] mt-4 mb-8 max-w-2xl md:text-lg">
            Milkdown is free and open source. Your sponsorship gives the
            maintainer more time to fix bugs, add features and write docs.
          </p>
          <a href={sponsorUrl} target="_blank" rel="noreferrer">
            <Button primary icon="favorite" text="Sponsor" />
          </a>
        </section>
      </div>
    </div>
  )
}
