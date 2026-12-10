import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="m-0 text-3xl font-extrabold">Page not found</h1>
      <p className="m-0 text-ink-muted">This page does not exist.</p>
      <Link to="/" className="btn-primary rounded-2xl px-6 py-3 font-bold no-underline">
        Go home
      </Link>
    </main>
  )
}
