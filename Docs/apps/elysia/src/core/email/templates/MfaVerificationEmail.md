# MfaVerificationEmail.tsx

- **Source**: [`core/email/templates/MfaVerificationEmail.tsx`](../../../../../../../apps/elysia/src/core/email/templates/MfaVerificationEmail.tsx)
- **Layer / Role**: Email Template (React Email)

## Exported Types, Methods & Algorithms

### `interface MfaVerificationEmailProps` (L15)

### `const MfaVerificationEmail` (L21)

- **1.** `[Return]`  — `<Html> <Head /> <Preview>{`Your ${appName} verification code is ${code}`}</Preview> <Body style={main}> <Container style={container}> {/* Header */} <Section style={headerSection}> ...`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `EMAIL_EXPIRY_MINUTES`

### External / Workspace Packages
- `react` — `React`
- `@react-email/components` — `Html`, `Head`, `Body`, `Container`, `Section`, `Text`, `Heading`, `Hr`, `Preview`

### Called By / Imported By
- _None_
