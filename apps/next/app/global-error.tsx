"use client"

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="gap-4 flex flex-col items-center text-center">
          <h2 className="text-xl font-semibold">Something went wrong</h2>
          <button onClick={() => reset()} className="rounded px-4 py-2 text-sm text-primary-vibrant-foreground bg-primary-vibrant">
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
