import { Component, type ReactNode } from 'react'

type PageGuardProps = { saved: boolean; children: ReactNode }

// If saved content ever breaks the page, I do not want visitors to see a blank screen.
// PageGuard catches the error. If saved content was used on this load, it reloads the page once
// with ?builtin, and a load with ?builtin never asks for saved content. So it cannot loop:
// the second load only has the built-in content. ?builtin also works by hand as an escape.
export class PageGuard extends Component<PageGuardProps, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  componentDidCatch(err: unknown) {
    console.error(err)
    if (!this.props.saved) return
    const url = new URL(location.href)
    url.searchParams.set('builtin', '1')
    location.replace(url)
  }
  render() {
    if (!this.state.broken) return this.props.children
    // while the reload starts there is nothing to show; without saved content this is a real bug
    if (this.props.saved) return null
    return <p style={{ padding: 24, fontSize: 20 }}>Something went wrong on this page. Please reload it.</p>
  }
}
