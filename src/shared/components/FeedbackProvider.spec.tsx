// Os três modais viram dublês que expõem as props como texto. O que está sob
// teste aqui é o provider: a tradução de showSuccess/showError/showConfirm em
// props de modal e o encadeamento dos callbacks. Renderizar os modais de
// verdade testaria os modais, não isto.
jest.mock('@shared/components/SuccessModal', () => {
  const { Text, TouchableOpacity } = require('react-native');
  const ReactLocal = require('react');
  return {
    __esModule: true,
    default: ({ visible, title, message, primaryLabel, onPrimary }: any) =>
      visible
        ? ReactLocal.createElement(
            TouchableOpacity,
            { testID: 'sucesso', onPress: onPrimary },
            ReactLocal.createElement(Text, null, `sucesso|${title}|${message}|${primaryLabel}`),
          )
        : null,
  };
});

jest.mock('@shared/components/ErrorModal', () => {
  const { Text, TouchableOpacity } = require('react-native');
  const ReactLocal = require('react');
  return {
    __esModule: true,
    default: ({ visible, title, message, primaryLabel, onPrimary }: any) =>
      visible
        ? ReactLocal.createElement(
            TouchableOpacity,
            { testID: 'erro', onPress: onPrimary },
            ReactLocal.createElement(Text, null, `erro|${title}|${message}|${primaryLabel}`),
          )
        : null,
  };
});

jest.mock('@shared/components/ConfirmModal', () => {
  const { Text, TouchableOpacity, View } = require('react-native');
  const ReactLocal = require('react');
  return {
    __esModule: true,
    default: ({
      visible,
      title,
      message,
      confirmLabel,
      cancelLabel,
      destructive,
      onConfirm,
      onCancel,
    }: any) =>
      visible
        ? ReactLocal.createElement(
            View,
            { testID: 'confirma' },
            ReactLocal.createElement(
              Text,
              null,
              `confirma|${title}|${message}|${confirmLabel}|${cancelLabel}|${String(destructive)}`,
            ),
            ReactLocal.createElement(
              TouchableOpacity,
              { testID: 'botao-confirmar', onPress: onConfirm },
              ReactLocal.createElement(Text, null, 'confirmar'),
            ),
            ReactLocal.createElement(
              TouchableOpacity,
              { testID: 'botao-cancelar', onPress: onCancel },
              ReactLocal.createElement(Text, null, 'cancelar'),
            ),
          )
        : null,
  };
});

import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';

import { FeedbackProvider, useFeedback } from './FeedbackProvider';

/** Dispara a chamada que o teste quiser e mostra que está vivo. */
function Consumidor({ aoMontar }: { aoMontar?: (api: ReturnType<typeof useFeedback>) => void }) {
  const api = useFeedback();
  return (
    <TouchableOpacity testID="disparar" onPress={() => aoMontar?.(api)}>
      <Text>tela</Text>
    </TouchableOpacity>
  );
}

function montar(aoMontar?: (api: ReturnType<typeof useFeedback>) => void) {
  const utils = render(
    <FeedbackProvider>
      <Consumidor aoMontar={aoMontar} />
    </FeedbackProvider>,
  );
  return utils;
}

/** Monta, dispara a ação e devolve. Evita repetir o fireEvent em cada teste. */
function disparar(acao: (api: ReturnType<typeof useFeedback>) => void) {
  montar(acao);
  fireEvent.press(screen.getByTestId('disparar'));
}

describe('FeedbackProvider', () => {
  describe('fora do provider', () => {
    // Falhar alto aqui é melhor que devolver undefined e estourar depois, longe
    // da causa, quando alguém chamar showError num componente desencaixado.
    it('useFeedback explica o que faltou', () => {
      const silencio = jest.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => render(<Consumidor />)).toThrow(
        'useFeedback deve ser usado dentro de <FeedbackProvider>',
      );

      silencio.mockRestore();
    });
  });

  describe('estado inicial', () => {
    it('não mostra modal nenhum antes de alguém pedir', () => {
      montar();

      expect(screen.queryByTestId('sucesso')).toBeNull();
      expect(screen.queryByTestId('erro')).toBeNull();
      expect(screen.queryByTestId('confirma')).toBeNull();
      expect(screen.getByText('tela')).toBeTruthy();
    });
  });

  describe('showSuccess', () => {
    it('mostra a mensagem com título e botão padrão', () => {
      disparar(api => api.showSuccess('Agendamento criado'));

      expect(screen.getByText('sucesso|Tudo certo!|Agendamento criado|OK')).toBeTruthy();
    });

    it('aceita título e rótulo próprios', () => {
      disparar(api => api.showSuccess('Pronto', { title: 'Enviado', primaryLabel: 'Fechar' }));

      expect(screen.getByText('sucesso|Enviado|Pronto|Fechar')).toBeTruthy();
    });

    it('não abre o modal de erro junto', () => {
      disparar(api => api.showSuccess('ok'));

      expect(screen.queryByTestId('erro')).toBeNull();
      expect(screen.queryByTestId('confirma')).toBeNull();
    });
  });

  describe('showError', () => {
    it('mostra a mensagem com título e botão padrão', () => {
      disparar(api => api.showError('Falha ao salvar'));

      expect(screen.getByText('erro|Ops|Falha ao salvar|Entendi')).toBeTruthy();
    });

    it('aceita título e rótulo próprios', () => {
      disparar(api => api.showError('Sem rede', { title: 'Offline', primaryLabel: 'Ok' }));

      expect(screen.getByText('erro|Offline|Sem rede|Ok')).toBeTruthy();
    });
  });

  describe('fechar sucesso e erro', () => {
    it('fecha o modal ao tocar no botão', () => {
      disparar(api => api.showSuccess('ok'));
      expect(screen.getByTestId('sucesso')).toBeTruthy();

      fireEvent.press(screen.getByTestId('sucesso'));

      expect(screen.queryByTestId('sucesso')).toBeNull();
    });

    // O onClose é o que leva a pessoa para a próxima tela depois do "OK". Se
    // ele não disparar, o fluxo trava num modal fechado sem nada acontecer.
    it('chama o onClose do sucesso', () => {
      const aoFechar = jest.fn();
      disparar(api => api.showSuccess('ok', { onClose: aoFechar }));

      fireEvent.press(screen.getByTestId('sucesso'));

      expect(aoFechar).toHaveBeenCalledTimes(1);
    });

    it('chama o onClose do erro', () => {
      const aoFechar = jest.fn();
      disparar(api => api.showError('ruim', { onClose: aoFechar }));

      fireEvent.press(screen.getByTestId('erro'));

      expect(aoFechar).toHaveBeenCalledTimes(1);
    });

    it('não estoura quando não há onClose', () => {
      disparar(api => api.showError('ruim'));

      expect(() => fireEvent.press(screen.getByTestId('erro'))).not.toThrow();
      expect(screen.queryByTestId('erro')).toBeNull();
    });
  });

  describe('showConfirm', () => {
    const pergunta = {
      title: 'Excluir serviço',
      message: 'Esta ação não pode ser desfeita.',
      confirmLabel: 'Excluir',
      cancelLabel: 'Manter',
      destructive: true,
    };

    it('repassa todas as opções para o modal', () => {
      disparar(api => api.showConfirm({ ...pergunta, onConfirm: jest.fn() }));

      expect(
        screen.getByText(
          'confirma|Excluir serviço|Esta ação não pode ser desfeita.|Excluir|Manter|true',
        ),
      ).toBeTruthy();
    });

    // Passa `undefined`, não `false`: o `: false` do provider só vale quando o
    // diálogo NÃO é confirm. Inofensivo porque o ConfirmModal declara
    // `destructive = false` como padrão — mas fica registrado que é assim, para
    // ninguém depender de receber um booleano aqui.
    it('não marca como destrutivo quando não informado', () => {
      disparar(api =>
        api.showConfirm({
          title: 'Sair',
          message: 'Deseja sair?',
          confirmLabel: 'Sair',
          onConfirm: jest.fn(),
        }),
      );

      expect(screen.getByText('confirma|Sair|Deseja sair?|Sair|undefined|undefined')).toBeTruthy();
    });

    it('executa a ação ao confirmar e fecha', () => {
      const aoConfirmar = jest.fn();
      disparar(api => api.showConfirm({ ...pergunta, onConfirm: aoConfirmar }));

      fireEvent.press(screen.getByTestId('botao-confirmar'));

      expect(aoConfirmar).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('confirma')).toBeNull();
    });

    // Cancelar não pode executar a ação — é a diferença entre apagar e não
    // apagar o serviço de alguém.
    it('não executa a ação ao cancelar', () => {
      const aoConfirmar = jest.fn();
      const aoCancelar = jest.fn();
      disparar(api =>
        api.showConfirm({ ...pergunta, onConfirm: aoConfirmar, onCancel: aoCancelar }),
      );

      fireEvent.press(screen.getByTestId('botao-cancelar'));

      expect(aoConfirmar).not.toHaveBeenCalled();
      expect(aoCancelar).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('confirma')).toBeNull();
    });

    it('fecha normalmente quando não há onCancel', () => {
      disparar(api => api.showConfirm({ ...pergunta, onConfirm: jest.fn() }));

      expect(() => fireEvent.press(screen.getByTestId('botao-cancelar'))).not.toThrow();
      expect(screen.queryByTestId('confirma')).toBeNull();
    });
  });

  // Só existe um estado de diálogo. Dois pedidos seguidos não podem empilhar
  // dois modais na tela.
  describe('um diálogo por vez', () => {
    it('o segundo pedido substitui o primeiro', () => {
      const vezes = [
        (api: ReturnType<typeof useFeedback>) => api.showSuccess('primeiro'),
        (api: ReturnType<typeof useFeedback>) => api.showError('segundo'),
      ];
      let n = 0;
      montar(api => vezes[n++](api));

      fireEvent.press(screen.getByTestId('disparar'));
      expect(screen.getByTestId('sucesso')).toBeTruthy();

      fireEvent.press(screen.getByTestId('disparar'));

      expect(screen.queryByTestId('sucesso')).toBeNull();
      expect(screen.getByText('erro|Ops|segundo|Entendi')).toBeTruthy();
    });

    it('confirmar substitui um erro aberto', () => {
      const vezes = [
        (api: ReturnType<typeof useFeedback>) => api.showError('primeiro'),
        (api: ReturnType<typeof useFeedback>) =>
          api.showConfirm({
            title: 'Certeza?',
            message: 'Vai mesmo',
            confirmLabel: 'Vou',
            onConfirm: jest.fn(),
          }),
      ];
      let n = 0;
      montar(api => vezes[n++](api));

      fireEvent.press(screen.getByTestId('disparar'));
      fireEvent.press(screen.getByTestId('disparar'));

      expect(screen.queryByTestId('erro')).toBeNull();
      expect(screen.getByTestId('confirma')).toBeTruthy();
    });
  });
});
