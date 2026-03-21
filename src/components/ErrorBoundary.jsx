import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-red-900 text-white p-8">
          <h1 className="text-2xl font-bold mb-4">Something went wrong.</h1>
          <div className="bg-black/50 p-4 rounded overflow-auto">
            <h2 className="text-xl text-red-300 mb-2">Error:</h2>
            <pre className="whitespace-pre-wrap mb-4">{this.state.error && this.state.error.toString()}</pre>
            <h2 className="text-xl text-red-300 mb-2">Component Stack:</h2>
            <pre className="whitespace-pre-wrap text-sm">{this.state.errorInfo && this.state.errorInfo.componentStack}</pre>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
