import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function EleuthiaPage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/eleuthia/auth/login")
  }

  redirect(`/eleuthia/users/${session.user.id}`)
}
