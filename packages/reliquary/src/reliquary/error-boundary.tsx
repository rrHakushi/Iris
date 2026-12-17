"use client"

import * as React from "react"
import { Alert, AlertBody, AlertHeader, Button } from "@NamelessLiberty/hephaestus"
import { useTranslations } from "next-intl"

export interface ReliquaryErrorBoundaryProps {
  children: React.ReactNode
  fallbackNodeName?: string
  resetKey?: string
}

interface ReliquaryErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

function ReliquaryErrorFallback({
  fallbackNodeName,
  errorMessage,
  onRetry,
}: {
  fallbackNodeName?: string
  errorMessage?: string
  onRetry: () => void
}) {
  const t = useTranslations("reliquary.editor")
  return (
    <Alert priority="high">
      <AlertHeader>
        Render error in {fallbackNodeName || "component"}
      </AlertHeader>
      <AlertBody className="flex flex-col gap-3">
        <span>{errorMessage || "An unexpected error occurred."}</span>
        <div>
          <Button size="xs" variant="outline" onClick={onRetry}>
            {t("retry")}
          </Button>
        </div>
      </AlertBody>
    </Alert>
  )
}

export class ReliquaryErrorBoundary extends React.Component<
  ReliquaryErrorBoundaryProps,
  ReliquaryErrorBoundaryState
> {
  constructor(props: ReliquaryErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ReliquaryErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidUpdate(prevProps: ReliquaryErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null })
    }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`[Reliquary] Error rendering <${this.props.fallbackNodeName || "Node"}>:`, error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <ReliquaryErrorFallback
          fallbackNodeName={this.props.fallbackNodeName}
          errorMessage={this.state.error?.message}
          onRetry={() => this.setState({ hasError: false, error: null })}
        />
      )
    }

    return this.props.children
  }
}
