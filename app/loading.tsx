export default function Loading() {
  return (
    <div role="status" className="wrap min-h-screen pt-48 animate-pulse">
      <span className="sr-only">Loading page</span>
      <div className="w-1/5 h-4 rounded-2xl bg-elevated" />
      <div className="mt-10 w-3/5 h-24 rounded-2xl bg-elevated" />
      <div className="mt-10 w-2/5 h-12 rounded-2xl bg-deep" />
    </div>
  )
}
