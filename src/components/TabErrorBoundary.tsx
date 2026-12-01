import React, { Component, ComponentType, ErrorInfo, ReactNode, lazy } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

function isChunkLoadError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('loading chunk') ||
    msg.includes('chunkloaderror')
  );
}

export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    const delays = [0, 450, 1200];
    let lastError: unknown;

    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt] > 0) {
        await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
      }
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        if (!isChunkLoadError(err)) {
          throw err;
        }
      }
    }

    if (typeof window !== 'undefined' && isChunkLoadError(lastError)) {
      const reloadKey = 'glprofit_chunk_reload_ts';
      const lastReload = Number(sessionStorage.getItem(reloadKey) || '0');
      const now = Date.now();
      if (!lastReload || now - lastReload > 15000) {
        sessionStorage.setItem(reloadKey, String(now));
        window.location.reload();
        return new Promise<{ default: T }>(() => {});
      }
    }

    throw lastError;
  });
}

interface TabErrorBoundaryProps {
  resetKey: string;
  children: ReactNode;
}

interface TabErrorBoundaryState {
  hasError: boolean;
  isModuleFetchError: boolean;
}

export class TabErrorBoundary extends Component<TabErrorBoundaryProps, TabErrorBoundaryState> {
  declare props: Readonly<TabErrorBoundaryProps>;
  declare setState: (state: Partial<TabErrorBoundaryState>) => void;

  state: TabErrorBoundaryState = {
    hasError: false,
    isModuleFetchError: false,
  };

  constructor(props: TabErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(error: Error): TabErrorBoundaryState {
    return {
      hasError: true,
      isModuleFetchError: isChunkLoadError(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.warn('[TabErrorBoundary] Falha ao carregar módulo:', error?.message || error, info?.componentStack);
  }

  componentDidUpdate(prevProps: TabErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, isModuleFetchError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-6 sm:p-8 text-center max-w-lg mx-auto my-8 shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 mb-3">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            {this.state.isModuleFetchError
              ? 'Não foi possível carregar este módulo agora'
              : 'Ocorreu uma falha temporária nesta aba'}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
            {this.state.isModuleFetchError
              ? 'Sua conexão oscilou ou uma atualização do sistema foi publicada. Clique abaixo para tentar novamente.'
              : 'Algo inesperado aconteceu ao abrir este painel. Você pode tentar recarregar o módulo.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, isModuleFetchError: false })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-xs cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Tentar Novamente</span>
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <span>Recarregar Sistema</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
