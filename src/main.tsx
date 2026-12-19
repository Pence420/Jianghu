import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// React otherwise unmounts the entire game on a render error, leaving only the black body.
class GameBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="grid min-h-dvh place-content-center gap-5 text-center">
        <h1 className="text-3xl font-display text-[#e5ca87]">Jianghu Obscura</h1>
        <p>The game stopped drawing. Reopen the title to resume from your last save.</p>
        <a href="?canvas=1" className="border border-[#e5ca87] p-3">
          Reopen in Canvas mode
        </a>
      </main>
    );
  }
}
createRoot(document.getElementById('root')!).render(
  <GameBoundary>
    <App />
  </GameBoundary>,
);
