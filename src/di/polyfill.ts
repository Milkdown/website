// `@enorim/di` calls `[Symbol.dispose]()` on services when a provider is disposed.
// Some browsers do not have `Symbol.dispose` yet. Without it, a method named
// `[Symbol.dispose]` gets the key "undefined" and the provider never calls it.
if (typeof Symbol.dispose !== 'symbol') {
  Object.defineProperty(Symbol, 'dispose', {
    value: Symbol('Symbol.dispose'),
  })
}

/// The same value as `Symbol.dispose`, after the polyfill. Use it as the
/// method key in services: the import makes sure that the polyfill runs
/// before the class is declared.
///
/// @example
/// class MyService {
///   [disposeSymbol]() {}
/// }
export const disposeSymbol: typeof Symbol.dispose = Symbol.dispose
