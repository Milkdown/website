import { createScope } from '@enorim/di'

export * from './AgentDemoService'

/// The DI scope of one agent demo on the home page.
export const AgentDemoScope = createScope('agent-demo')
