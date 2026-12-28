import { createIdentifier } from '@enorim/di'

import type { DocSearch } from '@/utils/types'

export type DocSearchConfig = DocSearch
export const DocSearchConfig =
  createIdentifier<DocSearchConfig>('DocSearchConfig')
