"use client"

import * as React from "react"
import { Alert, AlertBody, AlertHeader, Button } from "@NamelessLiberty/hephaestus"

export interface ReliquaryErrorBoundaryProps {
  children: React.ReactNode
  fallbackNodeName?: string
  resetKey?: string
}

interface ReliquaryErrorBoundaryState {
  hasError: boolean
  error: Error | null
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
        <Alert priority="high">
          <AlertHeader>
            Render error in {this.props.fallbackNodeName || "component"}
          </AlertHeader>
          <AlertBody className="flex flex-col gap-3">
            <span>{this.state.error?.message || "An unexpected error occurred."}</span>
            <div>
              <Button
                size="xs"
                variant="outline"
                onClick={() => this.setState({ hasError: false, error: null })}
              >
                Retry
              </Button>
            </div>
          </AlertBody>
        </Alert>
      )
    }

    return this.props.children
  }
}
