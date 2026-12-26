import { Component } from 'react';

/** Shows `fallback` instead of a blank site when part of it can't be downloaded or shown. */
export default class LoadBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
