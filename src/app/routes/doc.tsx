import { ProsemirrorAdapterProvider } from '@prosemirror-adapter/react'
import { data } from 'react-router'

import Doc from '@/components/doc-editor'
import { getDocById } from '@/lib/docs.server'
import { docConfig } from '@/routes'
import { seo } from '@/utils/seo'
import { toTitle } from '@/utils/title'

import type { Route } from './+types/doc'

import { NotFoundBoundary } from './not-found'

export async function loader({ params }: Route.LoaderArgs) {
  const { id, scope } = params
  const config = docConfig.find((item) => item.scope === scope)
  if (!config?.items.includes(id)) throw data(null, { status: 404 })

  const content = await getDocById(id, scope)
  return { content }
}

export const meta = ({ loaderData, params, location }: Route.MetaArgs) =>
  loaderData
    ? seo({
        title: toTitle(params.id),
        ogDescription: loaderData.content.slice(0, 100) + '...',
        pathname: location.pathname,
      })
    : seo({ title: 'Page Not Found' })

export const ErrorBoundary = NotFoundBoundary

function getEditUrl(id: string, scope: string) {
  const config = docConfig.find((item) => item.scope === scope)
  const repo = config?.repo ?? 'website'
  const dir = config?.dir ?? scope

  return `https://github.com/Milkdown/${repo}/edit/main/docs/${dir}/${id}.md`
}

export default function DocRenderer({
  loaderData,
  params,
}: Route.ComponentProps) {
  const url = getEditUrl(params.id, params.scope)
  return (
    <div className="mx-8 pt-24 pb-10 md:mx-24 md:pb-24 lg:mx-40 xl:mx-80 2xl:mx-auto 2xl:max-w-4xl">
      <ProsemirrorAdapterProvider>
        <Doc url={url} content={loaderData.content} />
      </ProsemirrorAdapterProvider>
    </div>
  )
}
