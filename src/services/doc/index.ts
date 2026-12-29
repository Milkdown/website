import { createScope } from '@enorim/di'

export * from './DocService'

/// The DI scope of one doc or blog page.
export const DocScope = createScope('doc')
