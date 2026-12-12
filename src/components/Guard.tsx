import { Component, type ErrorInfo, type ReactNode } from 'react'

type GuardProps = { name: string; children: ReactNode }

// If one section throws (say bad content saved from the admin page), only that section disappears.
// The rest of the page keeps working, and the error goes to the console.
export class Guard extends Component<GuardProps, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`The "${this.props.name}" part of the page failed, so it is hidden.`, error, info.componentStack)
  }
  render() {
    return this.state.broken ? null : this.props.children
  }
}
