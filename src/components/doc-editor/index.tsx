import { Crepe } from '@milkdown/crepe'
import { editorViewCtx, editorViewOptionsCtx } from '@milkdown/kit/core'
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener'
import { outline } from '@milkdown/kit/utils'
import { eclipse } from '@uiw/codemirror-theme-eclipse'
import { nord } from '@uiw/codemirror-theme-nord'
import { FC, useEffect, useRef, useState } from 'react'

import Outline from '@/components/outline'
import { useService, useServiceAtomValue } from '@/di'
import { ThemeService } from '@/services/theme'
import { ToastService } from '@/services/toast'

import { Button } from './Button'
import { iframePlugin } from './iframePlugin'

const Doc: FC<{ content: string; url: string }> = ({ content, url }) => {
  const [outlines, setOutlines] = useState<
    { text: string; level: number; id: string }[]
  >([])
  const darkMode = useServiceAtomValue(useService(ThemeService), 'darkMode')
  const divRef = useRef<HTMLDivElement>(null)
  const toast = useService(ToastService)
  const loading = useRef(false)

  useEffect(() => {
    if (!divRef.current || loading.current) return
    loading.current = true
    const crepe = new Crepe({
      root: divRef.current,
      defaultValue: content,
      features: {
        [Crepe.Feature.BlockEdit]: false,
        [Crepe.Feature.Latex]: false,
      },
      featureConfigs: {
        [Crepe.Feature.CodeMirror]: {
          theme: darkMode ? nord : eclipse,
        },
        [Crepe.Feature.LinkTooltip]: {
          onCopyLink: () => {
            toast.show('Link copied', 'success')
          },
        },
      },
    })
    const editor = crepe.editor
    editor
      .config((ctx) => {
        ctx.set(editorViewOptionsCtx, {
          attributes: {
            class: 'w-full max-w-full box-border p-4',
            spellcheck: 'false',
          },
        })

        ctx
          .get(listenerCtx)
          .mounted((mountedCtx) => {
            setOutlines(outline()(mountedCtx))
          })
          .markdownUpdated((updatedCtx) => {
            const view = updatedCtx.get(editorViewCtx)
            if (view.state?.doc) setOutlines(outline()(updatedCtx))
          })
      })
      .use(iframePlugin)
      .use(listener)

    crepe.create().then(() => {
      loading.current = false
    })

    return () => {
      if (loading.current) return
      crepe.destroy()
    }
  }, [content, darkMode, toast])

  return (
    <>
      <div className="crepe crepe-doc" ref={divRef} />
      <div className="fixed inset-y-32 right-20 hidden flex-col gap-4 overflow-y-auto xl:flex xl:w-60 2xl:right-[calc(50vw-28rem-15rem)]">
        <a className="float-right" href={url} target="_blank">
          <Button primary text="Edit on github" icon="edit" />
        </a>
        <Outline items={outlines} />
      </div>
    </>
  )
}

export default Doc
