import { useHydrateAtoms } from 'jotai/utils'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { ReactElement } from 'react'

import type { PlaygroundMode } from '@/components/playground/atom'

import { Dual } from '@/components/playground'
import { markdown, mode, templates } from '@/components/playground/atom'
import {
  getPlaygroundMdxTemplate,
  getPlaygroundTemplate,
} from '@/pages/api/playground'
import { decode } from '@/utils/share'

type Templates = Record<PlaygroundMode, string>

export async function getStaticProps() {
  const [markdownTemplate, mdxTemplate] = await Promise.all([
    getPlaygroundTemplate(),
    getPlaygroundMdxTemplate(),
  ])
  const props: { templates: Templates } = {
    templates: { markdown: markdownTemplate, mdx: mdxTemplate },
  }
  return { props }
}

const HydrateAtoms = ({
  children,
  templates: value,
}: {
  children: ReactElement
  templates: Templates
}) => {
  const router = useRouter()
  const path = router.asPath
  const [_, search = ''] = path.split('?')
  const searchParams = new URLSearchParams(search)
  const text = searchParams.get('text')
  const currentMode: PlaygroundMode =
    searchParams.get('mode') === 'mdx' ? 'mdx' : 'markdown'
  const content = text ? decode(text) : value[currentMode]

  useHydrateAtoms([
    [templates, value],
    [mode, currentMode],
    [markdown, content],
  ])

  return children
}

export default function Playground(props: { templates: Templates }) {
  return (
    <>
      <Head>
        <title>Playground | Milkdown</title>
      </Head>
      <div className="m-0 grid grid-rows-1 border-b border-gray-300 md:mt-0 md:grid-cols-2 dark:border-gray-600">
        <HydrateAtoms templates={props.templates}>
          <Dual />
        </HydrateAtoms>
      </div>
    </>
  )
}
