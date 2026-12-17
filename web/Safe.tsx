import { Component, type ReactNode } from 'react'

/** Hides one broken part instead of letting it blank the whole store. */
export class Safe extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
