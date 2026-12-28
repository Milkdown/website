import { createStore } from 'jotai'

/// Holds the jotai store of a DI scope. Services write their atoms to this
/// store, and React reads the atoms from it with `useServiceAtomValue`.
export class JotaiStoreProvider {
  readonly store = createStore()
}
