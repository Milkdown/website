import { useHydrateAtoms } from 'jotai/utils'
import { ReactElement } from 'react'
import { useSearchParams } from 'react-router'

import { Dual } from '@/components/playground'
import { markdown } from '@/components/playground/atom'
import { getPlaygroundTemplate } from '@/lib/playground.server'
import { seo } from '@/utils/seo'
import { decode } from '@/utils/share'

import type { Route } from './+types/playground'

export async function loader() {
  const template = await getPlaygroundTemplate()
  return { template }
}

export const meta = () => seo({ title: 'Playground', pathname: '/playground' })

const HydrateAtoms = ({
  children,
  template,
}: {
  children: ReactElement
  template: string
}) => {
  const [searchParams] = useSearchParams()
  const text = searchParams.get('text')
  const value = text ? decode(text) : template

  useHydrateAtoms([[markdown, value]])

  return children
}

export default function Playground({ loaderData }: Route.ComponentProps) {
  return (
    <div className="m-0 grid grid-rows-1 border-b border-gray-300 md:mt-0 md:grid-cols-2 dark:border-gray-600">
      <HydrateAtoms template={loaderData.template}>
        <Dual />
      </HydrateAtoms>
    </div>
  )
}
