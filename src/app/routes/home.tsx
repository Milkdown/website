import clsx from 'clsx'
import { Link } from 'react-router'

import { clientOnly } from '@/components/client-only'
import { Button } from '@/components/home/Button'
import { InfoCard } from '@/components/home/InfoCard'
import { Liquid } from '@/components/liquid'
import Loading from '@/components/loading'
import { seo } from '@/utils/seo'

const gettingStarted = '/docs/guide/getting-started'
const playground = '/playground'
const aiGuide = '/docs/guide/ai-feature'
const agentBlog = '/blog/agent-sessions-in-milkdown'

export const meta = () => seo()

const HomeAgentDemo = clientOnly(
  () => import('@/components/home-agent-demo'),
  <Loading />
)

const steps = [
  {
    icon: 'edit_note',
    title: 'You write',
    desc: 'Edit rich text as in a normal editor. Milkdown keeps the document as clean Markdown, a format that people and models both read and write well.',
  },
  {
    icon: 'auto_awesome',
    title: 'AI proposes',
    desc: 'Stream the output of a model into the document, or give an agent tools that read, search and change the blocks of the document.',
  },
  {
    icon: 'rule',
    title: 'You decide',
    desc: 'Each AI change shows as a diff. Accept it, reject it, or edit it. The agent gets your decision in its next turn.',
  },
]

const InfoCardData = [
  {
    emoji: '📝',
    title: 'Markdown In, Markdown Out',
    desc: 'Markdown is the shared format of people and AI. People see rich text. Models read and write plain Markdown. Nothing gets lost between them.',
  },
  {
    emoji: '🧰',
    title: 'Tools for Agents',
    desc: 'Give a model tools such as get_outline, read_document and edit_block. Adapters for the Anthropic API, the OpenAI APIs and MCP are included.',
  },
  {
    emoji: '🔍',
    title: 'Review First',
    desc: 'In the review mode, the changes of the agent stay pending until the user accepts them. A write of the agent never replaces an edit of the user.',
  },
  {
    emoji: '🔌',
    title: 'Bring Your Own Model',
    desc: 'Milkdown does not call a model. Your app owns the model, the API key and the agent loop. Any stream of Markdown text works.',
  },
  {
    emoji: '🤝',
    title: 'Collaborative',
    desc: 'With Y.js, many people can edit one document in real time. The pending changes of an agent stay local until the user accepts them.',
  },
  {
    emoji: '🔩',
    title: 'Plugin Driven & Headless',
    desc: 'Every feature is a plugin, and the core has no CSS. Use the Crepe editor as it is, or build your own editor on ProseMirror and Remark.',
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
            The Markdown editor where humans and AI write together.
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
        <section className="mt-10 text-center md:mt-24">
          <h2 className="text-nord-neutral dark:text-nord-neutral-dark text-2xl font-bold md:text-4xl">
            One document, two authors
          </h2>
          <p className="text-nord-neutral/[.87] dark:text-nord-neutral-dark/[.87] mx-auto mt-4 max-w-2xl md:text-lg">
            Milkdown is more than a WYSIWYG editor. It is a place where people
            and AI work on the same Markdown document. The AI suggests, and the
            person stays in control.
          </p>
        </section>
        <div className="mt-8 md:mt-12">
          <HomeAgentDemo />
        </div>
        <p className="text-nord-neutral/[.7] dark:text-nord-neutral-dark/[.7] mt-3 text-center text-sm">
          You can also edit the note while the agent works. Learn how in{' '}
          <Link className="text-nord-primary underline" to={agentBlog}>
            Agent Sessions in Milkdown
          </Link>
          .
        </p>
        <div className="mt-10 grid grid-cols-1 gap-6 md:mt-20 md:grid-cols-3">
          {steps.map((step, i) => (
            <div
              key={step.title}
              className="text-nord-neutral/[.87] dark:text-nord-neutral-dark/[.87] text-center md:text-left"
            >
              <div className="text-nord-primary flex items-center justify-center gap-2 md:justify-start">
                <span className="material-symbols-outlined">{step.icon}</span>
                <span className="text-sm font-semibold">Step {i + 1}</span>
              </div>
              <div className="mt-2 text-lg font-bold md:text-xl">
                {step.title}
              </div>
              <p className="mt-2 text-sm font-light md:text-base">
                {step.desc}
              </p>
            </div>
          ))}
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
        <div className="mt-10 flex flex-col items-center gap-4 md:mt-20 sm:flex-row sm:justify-center sm:gap-10">
          <Link to={aiGuide}>
            <Button primary icon="auto_awesome" text="Read the AI Guide" />
          </Link>
          <Link to={gettingStarted}>
            <Button text="Get Started" />
          </Link>
        </div>
      </div>
    </div>
  )
}
