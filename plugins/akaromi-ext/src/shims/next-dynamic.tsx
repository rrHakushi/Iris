import React, { Suspense } from "react"

export default function dynamic<P extends object = any>(
  loader: () => Promise<{ default: React.ComponentType<P> } | React.ComponentType<P>>,
  _options?: { ssr?: boolean }
): React.ComponentType<P> {
  const LazyComp = React.lazy(async () => {
    const mod = await loader()
    return typeof mod === "function" ? { default: mod } : mod
  })
  return function DynamicWrapper(props: P) {
    return (
      <Suspense fallback={null}>
        <LazyComp {...props} />
      </Suspense>
    )
  }
}
