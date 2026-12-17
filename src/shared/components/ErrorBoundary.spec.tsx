const mockReportError = jest.fn();
jest.mock('@shared/services/crashlytics.service', () => ({
  reportError: (...a: unknown[]) => mockReportError(...a),
}));

import React from 'react';
import { Text } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';

import ErrorBoundary from './ErrorBoundary';

/**
 * Componente que quebra no render sob comando. `quebrar` é lido de fora a cada
 * render, então dá para "consertar" o filho antes de tocar em tentar novamente
 * — que é exatamente o que acontece na vida real quando o erro era transitório.
 */
let quebrar = true;
function Instavel() {
  if (quebrar) throw new Error('falha no render');
  return <Text>conteudo real</Text>;
}

/** Aninha o filho N níveis, para o componentStack do React passar de 300 chars. */
function Fundo({ nivel, children }: { nivel: number; children: React.ReactNode }) {
  if (nivel <= 0) return <>{children}</>;
  return <Fundo nivel={nivel - 1}>{children}</Fundo>;
}

describe('ErrorBoundary', () => {
  let silencio: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    quebrar = true;
    // O React escreve o erro capturado no console.error. Sem silenciar, cada
    // teste despeja um stack trace enorme na saída do Jest.
    silencio = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    silencio.mockRestore();
  });

  describe('caminho feliz', () => {
    it('mostra os filhos quando nada quebra', () => {
      quebrar = false;

      render(
        <ErrorBoundary>
          <Instavel />
        </ErrorBoundary>,
      );

      expect(screen.getByText('conteudo real')).toBeTruthy();
      expect(screen.queryByText('Algo deu errado')).toBeNull();
    });

    it('não reporta nada ao Crashlytics quando não há erro', () => {
      quebrar = false;

      render(
        <ErrorBoundary>
          <Instavel />
        </ErrorBoundary>,
      );

      expect(mockReportError).not.toHaveBeenCalled();
    });
  });

  describe('quando um filho quebra', () => {
    // A razão de existir deste componente: sem ele o usuário vê tela branca.
    it('troca o filho quebrado pela tela de erro', () => {
      render(
        <ErrorBoundary>
          <Instavel />
        </ErrorBoundary>,
      );

      expect(screen.queryByText('conteudo real')).toBeNull();
      expect(screen.getByText('Algo deu errado')).toBeTruthy();
    });

    it('explica o que houve e oferece saída', () => {
      render(
        <ErrorBoundary>
          <Instavel />
        </ErrorBoundary>,
      );

      expect(
        screen.getByText('Tivemos um problema inesperado. Você pode tentar novamente.'),
      ).toBeTruthy();
      expect(screen.getByText('Tentar novamente')).toBeTruthy();
    });

    it('reporta o erro ao Crashlytics', () => {
      render(
        <ErrorBoundary>
          <Instavel />
        </ErrorBoundary>,
      );

      expect(mockReportError).toHaveBeenCalledTimes(1);
      const [erro] = mockReportError.mock.calls[0];
      expect(erro).toBeInstanceOf(Error);
      expect((erro as Error).message).toBe('falha no render');
    });

    it('marca o contexto como vindo do ErrorBoundary', () => {
      render(
        <ErrorBoundary>
          <Instavel />
        </ErrorBoundary>,
      );

      const [, contexto] = mockReportError.mock.calls[0];
      expect(String(contexto).startsWith('ErrorBoundary')).toBe(true);
    });

    // O stack vai junto para dar onde o erro aconteceu, não só qual foi.
    it('inclui o componentStack no contexto', () => {
      render(
        <ErrorBoundary>
          <Instavel />
        </ErrorBoundary>,
      );

      const [, contexto] = mockReportError.mock.calls[0];
      expect(String(contexto)).toContain('Instavel');
    });

    // O corte em 300 existe porque o Crashlytics trunca chave de contexto longa
    // e o stack do React passa fácil de mil caracteres numa árvore real.
    it('corta o componentStack em 300 caracteres', () => {
      render(
        <ErrorBoundary>
          <Fundo nivel={40}>
            <Instavel />
          </Fundo>
        </ErrorBoundary>,
      );

      const [, contexto] = mockReportError.mock.calls[0];
      const stack = String(contexto).replace('ErrorBoundary: ', '');
      // Confirma que havia o que cortar: sem isto o teste passaria mesmo com o
      // slice removido, porque um stack curto já caberia no limite.
      expect(stack.length).toBe(300);
    });
  });

  describe('tentar novamente', () => {
    it('volta a mostrar os filhos quando o erro passou', () => {
      render(
        <ErrorBoundary>
          <Instavel />
        </ErrorBoundary>,
      );
      expect(screen.getByText('Algo deu errado')).toBeTruthy();

      quebrar = false;
      fireEvent.press(screen.getByText('Tentar novamente'));

      expect(screen.getByText('conteudo real')).toBeTruthy();
      expect(screen.queryByText('Algo deu errado')).toBeNull();
    });

    it('cai de volta na tela de erro se o problema continuar', () => {
      render(
        <ErrorBoundary>
          <Instavel />
        </ErrorBoundary>,
      );

      // `quebrar` continua true: o filho torna a estourar no re-render.
      fireEvent.press(screen.getByText('Tentar novamente'));

      expect(screen.getByText('Algo deu errado')).toBeTruthy();
      expect(mockReportError).toHaveBeenCalledTimes(2);
    });
  });

  // React sempre entrega um componentStack, então esta guarda não aparece em
  // render nenhum. Chamo o lifecycle direto porque é a única forma honesta de
  // exercitar o ramo — o alternativo seria fingir que ele não existe.
  describe('contexto sem componentStack', () => {
    it('reporta só "ErrorBoundary", sem dois-pontos solto', () => {
      const boundary = new ErrorBoundary({ children: null });
      const erro = new Error('sem stack');

      boundary.componentDidCatch(erro, {} as React.ErrorInfo);

      expect(mockReportError).toHaveBeenCalledWith(erro, 'ErrorBoundary');
    });

    it('trata componentStack vazio igual a ausente', () => {
      const boundary = new ErrorBoundary({ children: null });
      const erro = new Error('stack vazio');

      boundary.componentDidCatch(erro, { componentStack: '' } as React.ErrorInfo);

      expect(mockReportError).toHaveBeenCalledWith(erro, 'ErrorBoundary');
    });
  });
});
