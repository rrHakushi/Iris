import type { Metadata } from "next"
import { LanguageSelector, LoginCard } from "@NamelessLiberty/eleuthia"
import { isAccountCreationAllowed } from "@/config/iris-config"

export const metadata: Metadata = {
  title: "Eleuthia | Auth > Login",
  description: "Eleuthia Account Login",
}

export default async function LoginPage() {
  const allowRegistration = isAccountCreationAllowed()

  return (
    <main className="p-4 sm:p-6 md:p-10 lg:p-12 relative flex min-h-svh w-full flex-col items-center justify-center overflow-hidden bg-(--background)">
      <div aria-hidden="true" className="inset-0 pointer-events-none absolute bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--color-grey-vibrant)_12%,transparent),transparent_55%)]" />
      <LanguageSelector variant="floating" />
      <div className="max-w-md md:max-w-4xl lg:max-w-[960px] relative w-full">
        <LoginCard allowRegistration={allowRegistration} />
      </div>
    </main>
  )
}
