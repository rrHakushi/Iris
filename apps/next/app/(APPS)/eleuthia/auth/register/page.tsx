import type { Metadata } from "next"
import { LanguageSelector, RegisterCard } from "@NamelessLiberty/eleuthia"
import { isAccountCreationAllowed } from "@/config/iris-config"

export const metadata: Metadata = {
  title: "Eleuthia | Auth > Register",
  description: "Eleuthia Account Register",
}

export default async function RegisterPage() {
  const allowRegistration = isAccountCreationAllowed()

  return (
    <main className="relative flex min-h-svh w-full flex-col items-center justify-center overflow-hidden bg-(--background) p-4 sm:p-6 md:p-10 lg:p-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--color-grey-vibrant)_12%,transparent),transparent_55%)]" />
      <LanguageSelector variant="floating" />
      <div className="relative w-full max-w-md md:max-w-4xl lg:max-w-[960px]">
        <RegisterCard allowRegistration={allowRegistration} />
      </div>
    </main>
  )
}
