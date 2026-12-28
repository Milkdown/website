import type { ReactElement } from 'react'

import { useSearchParams } from 'react-router'

import { Dual } from '@/components/playground'
import { DIContext, useService, useSetupDIProvider } from '@/di'
import { getPlaygroundTemplate } from '@/lib/playground.server'
import { rootContainer } from '@/services/container'
import { PlaygroundScope, PlaygroundService } from '@/services/playground'
import { seo } from '@/utils/seo'
import { decode } from '@/utils/share'

import type { Route } from './+types/playground'

export async function loader() {
  const template = await getPlaygroundTemplate()
  return { template }
}

export const meta = () => seo({ title: 'Playground', pathname: '/playground' })

const Hydrate = ({
  children,
  template,
}: {
  children: ReactElement
  template: string
}) => {
  const [searchParams] = useSearchParams()
  const text = searchParams.get('text')
  const value = text ? decode(text) : template

  // `hydrate` sets the text only once for each service, so the render must
  // see it before the editors read it.
  useService(PlaygroundService).hydrate(value)

  return children
}

export default function Playground({ loaderData }: Route.ComponentProps) {
  const provider = useSetupDIProvider(rootContainer, PlaygroundScope)

  return (
    <DIContext value={provider}>
      <div className="m-0 grid grid-rows-1 border-b border-gray-300 md:mt-0 md:grid-cols-2 dark:border-gray-600">
        <Hydrate template={loaderData.template}>
          <Dual />
        </Hydrate>
      </div>
    </DIContext>
  )
}
