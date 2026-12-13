"use client"

import * as React from "react"
import {
  Checkbox,
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
  Input,
  Separator,
  Switch,
} from "@NamelessLiberty/hephaestus"

const MIN_USERNAME_LENGTH = 3

export default function FieldPage() {
  const [username, setUsername] = React.useState("")
  const [enableAlerts, setEnableAlerts] = React.useState(true)
  const [computeTier, setComputeTier] = React.useState(true)

  const usernameErrors =
    username.trim().length > 0 && username.trim().length < MIN_USERNAME_LENGTH
      ? [{ message: "Username must be at least 3 characters." }]
      : undefined

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Field
        </h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Composable form field primitives: <code>FieldSet</code>,{" "}
          <code>FieldLegend</code>, <code>FieldGroup</code>,{" "}
          <code>Field</code>, <code>FieldContent</code>,{" "}
          <code>FieldLabel</code>, <code>FieldTitle</code>,{" "}
          <code>FieldDescription</code>, <code>FieldSeparator</code>, and{" "}
          <code>FieldError</code>.
        </p>
      </header>

      <section className="rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <FieldSet className="max-w-lg">
          <FieldLegend>Account Profile</FieldLegend>
          <FieldDescription>
            Configure your workspace handle and notification preferences.
          </FieldDescription>

          <FieldGroup>
            <Field invalid={Boolean(usernameErrors)}>
              <FieldLabel htmlFor="field-username">Username</FieldLabel>
              <Input
                id="field-username"
                placeholder="ada_lovelace"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                invalid={Boolean(usernameErrors)}
              />
              <FieldDescription>
                Type fewer than 3 characters to preview <code>FieldError</code>.
              </FieldDescription>
              <FieldError errors={usernameErrors} />
            </Field>

            <FieldSeparator>Preferences</FieldSeparator>

            <Field orientation="horizontal">
              <FieldContent>
                <FieldTitle>Real-time alerts</FieldTitle>
                <FieldDescription>
                  Push live deployment statuses directly to the alert bus.
                </FieldDescription>
              </FieldContent>
              <Switch
                checked={enableAlerts}
                onCheckedChange={setEnableAlerts}
                aria-label="Real-time alerts"
              />
            </Field>

            <FieldLabel>
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldTitle>Dedicated GPU cluster</FieldTitle>
                  <FieldDescription>
                    Selectable card-style field wrapping a checkbox control.
                  </FieldDescription>
                </FieldContent>
                <Checkbox
                  checked={computeTier}
                  onCheckedChange={setComputeTier}
                />
              </Field>
            </FieldLabel>
          </FieldGroup>
        </FieldSet>
      </section>

      <Separator />

      <section className="rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <FieldGroup className="max-w-lg">
          <Field orientation="responsive">
            <FieldLabel htmlFor="field-email" className="min-w-32">
              Email
            </FieldLabel>
            <FieldContent>
              <Input
                id="field-email"
                type="email"
                placeholder="team@hephaestus.dev"
                validate
              />
              <FieldDescription>
                Responsive orientation stacks on narrow containers and aligns
                horizontally on wider ones.
              </FieldDescription>
            </FieldContent>
          </Field>
        </FieldGroup>
      </section>
    </div>
  )
}
