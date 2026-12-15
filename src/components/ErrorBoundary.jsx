import { Component } from 'react';
import { AlertTriangle, Download, RefreshCw } from 'lucide-react';

/**
 * Last-resort error boundary. Offers a raw-data export (straight from
 * LocalStorage, so it works even if app state is broken) and a reload.
 * It never deletes stored data.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('QuoraLite crashed:', error, info);
  }

  exportRawData = () => {
    try {
      const raw = window.localStorage.getItem('quoralite-data-v1') || '{}';
      const blob = new Blob([raw], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'quoralite-data-backup.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      /* nothing more we can do here */
    }
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="card max-w-md p-6 text-center" role="alert">
          <span className="inline-flex rounded-full bg-red-100 p-3 dark:bg-red-500/10">
            <AlertTriangle className="h-7 w-7 text-red-600 dark:text-red-400" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-serif text-xl font-bold text-stone-900 dark:text-white">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
            The app hit an unexpected error. Your saved data in this browser
            has <strong>not</strong> been deleted. Download a backup first,
            then reload the page.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-outline" onClick={this.exportRawData}>
              <Download className="h-4 w-4" aria-hidden="true" /> Download my data (JSON)
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => window.location.reload()}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Reload page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
