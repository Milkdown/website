import { createScope } from '@enorim/di'

export * from './PlaygroundService'

/// The DI scope of one Playground page.
export const PlaygroundScope = createScope('playground')
