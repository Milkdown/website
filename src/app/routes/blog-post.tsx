import { MilkdownProvider } from '@milkdown/react'
import { ProsemirrorAdapterProvider } from '@prosemirror-adapter/react'
import { data } from 'react-router'

import Doc from '@/components/doc-editor'
import { getDocById } from '@/lib/docs.server'
import { blogConfig } from '@/routes/blog-config'
import { seo } from '@/utils/seo'
import { toTitle } from '@/utils/title'

import type { Route } from './+types/blog-post'

import { NotFoundBoundary } from './not-found'

export async function loader({ params }: Route.LoaderArgs) {
  if (!blogConfig.some(({ id }) => id === params.id)) {
    throw data(null, { status: 404 })
  }

  const content = await getDocById(params.id, 'blogs')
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

function getEditUrl(id: string) {
  return `https://github.com/Milkdown/website/edit/main/docs/blogs/${id}.md`
}

export default function Blog({ loaderData, params }: Route.ComponentProps) {
  const url = getEditUrl(params.id)
  return (
    <div className="mx-8 pt-24 pb-10 md:mx-24 md:pb-24 lg:mx-40 xl:mx-80 2xl:mx-auto 2xl:max-w-4xl">
      <MilkdownProvider>
        <ProsemirrorAdapterProvider>
          <Doc url={url} content={loaderData.content} />
        </ProsemirrorAdapterProvider>
      </MilkdownProvider>
    </div>
  )
}
