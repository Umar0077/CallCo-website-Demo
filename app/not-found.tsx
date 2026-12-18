import { Action, Label } from '@/components/ui'
export default function NotFound() {
  return (
    <section className="wrap pt-52 pb-36">
      <Label>404</Label>
      <h1>Page not found.</h1>
      <div className="actions">
        <Action href="/">Return home</Action>
      </div>
    </section>
  )
}
