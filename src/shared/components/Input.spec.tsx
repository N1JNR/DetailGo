import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';

import { Input } from './Input';
import { colors } from '@shared/theme';

/**
 * O wrapper é a View que recebe `borderColor` dinâmico — é por ela que o campo
 * comunica foco e erro. Não tem testID no componente, então acho pela própria
 * prop que estou testando.
 */
function corDaBorda(): string | undefined {
  const views = screen.UNSAFE_getAllByType(View);
  for (const v of views) {
    const estilos = [v.props.style].flat(Infinity).filter(Boolean);
    const comBorda = estilos.find(
      (e: unknown) => e && typeof e === 'object' && 'borderColor' in (e as object),
    ) as { borderColor?: string } | undefined;
    if (comBorda?.borderColor) return comBorda.borderColor;
  }
  return undefined;
}

const campo = () => screen.UNSAFE_getByType(TextInput);

describe('Input', () => {
  describe('rótulo', () => {
    it('mostra o rótulo quando informado', () => {
      render(<Input label="E-mail" />);

      expect(screen.getByText('E-mail')).toBeTruthy();
    });

    it('não reserva espaço de rótulo quando não há', () => {
      render(<Input placeholder="Digite" />);

      expect(screen.UNSAFE_queryAllByType(Text)).toHaveLength(0);
    });
  });

  describe('mensagem de erro', () => {
    // A regra é `error && touched`: campo que a pessoa ainda não tocou não
    // pode acusar erro — senão o formulário nasce todo vermelho.
    it('não acusa erro antes de o campo ser tocado', () => {
      render(<Input error="Campo obrigatório" />);

      expect(screen.queryByText('Campo obrigatório')).toBeNull();
    });

    it('mostra o erro depois de tocado', () => {
      render(<Input error="Campo obrigatório" touched />);

      expect(screen.getByText('Campo obrigatório')).toBeTruthy();
    });

    it('não inventa erro em campo tocado e válido', () => {
      render(<Input label="Nome" touched />);

      expect(screen.UNSAFE_getAllByType(Text)).toHaveLength(1);
    });

    it('pinta a borda de erro quando o erro aparece', () => {
      render(<Input error="ruim" touched />);

      expect(corDaBorda()).toBe(colors.status.error);
    });

    // Erro ainda não tocado não pode nem pintar a borda.
    it('mantém a borda normal com erro não tocado', () => {
      render(<Input error="ruim" />);

      expect(corDaBorda()).toBe(colors.border.main);
    });
  });

  describe('foco', () => {
    it('começa com a borda neutra', () => {
      render(<Input />);

      expect(corDaBorda()).toBe(colors.border.main);
    });

    it('destaca a borda ao focar', () => {
      render(<Input />);

      fireEvent(campo(), 'focus');

      expect(corDaBorda()).toBe(colors.primary.main);
    });

    it('volta ao neutro ao desfocar', () => {
      render(<Input />);

      fireEvent(campo(), 'focus');
      fireEvent(campo(), 'blur');

      expect(corDaBorda()).toBe(colors.border.main);
    });

    // O erro vence o foco: campo focado e inválido continua vermelho.
    it('erro tem precedência sobre o foco', () => {
      render(<Input error="ruim" touched />);

      fireEvent(campo(), 'focus');

      expect(corDaBorda()).toBe(colors.status.error);
    });

    it('repassa o onBlur de quem usa o componente', () => {
      const aoSair = jest.fn();
      render(<Input onBlur={aoSair} />);

      fireEvent(campo(), 'blur');

      expect(aoSair).toHaveBeenCalledTimes(1);
    });

    it('não estoura ao desfocar sem onBlur', () => {
      render(<Input />);

      expect(() => fireEvent(campo(), 'blur')).not.toThrow();
    });
  });

  describe('campo de senha', () => {
    it('esconde o texto por padrão', () => {
      render(<Input isPassword />);

      expect(campo().props.secureTextEntry).toBe(true);
    });

    it('revela o texto ao tocar no olho', () => {
      render(<Input isPassword />);

      fireEvent.press(screen.UNSAFE_getAllByType(View)[0].findByProps({ accessible: true }));

      expect(campo().props.secureTextEntry).toBe(false);
    });

    it('esconde de novo no segundo toque', () => {
      render(<Input isPassword />);
      const olho = screen.UNSAFE_getAllByType(View)[0].findByProps({ accessible: true });

      fireEvent.press(olho);
      fireEvent.press(olho);

      expect(campo().props.secureTextEntry).toBe(true);
    });

    // Chega como `undefined`, não `false`: `isPassword && !showPassword` com
    // `isPassword` ausente devolve o próprio undefined. O React Native trata
    // igual a false, então o que importa é só que não seja verdadeiro.
    it('campo comum nunca esconde o texto', () => {
      render(<Input />);

      expect(campo().props.secureTextEntry).toBeFalsy();
    });
  });

  describe('ícones', () => {
    it('mostra o ícone da esquerda', () => {
      render(<Input leftIcon={<Text>esquerda</Text>} />);

      expect(screen.getByText('esquerda')).toBeTruthy();
    });

    it('mostra o ícone da direita', () => {
      render(<Input rightIcon={<Text>direita</Text>} />);

      expect(screen.getByText('direita')).toBeTruthy();
    });

    // O olho da senha ocupa a direita. Mostrar os dois empilharia ícone sobre
    // ícone no mesmo canto.
    it('o ícone da direita cede lugar ao olho da senha', () => {
      render(<Input isPassword rightIcon={<Text>direita</Text>} />);

      expect(screen.queryByText('direita')).toBeNull();
    });
  });

  describe('props do TextInput', () => {
    it('repassa placeholder e valor', () => {
      render(<Input placeholder="Seu nome" value="Jorge" onChangeText={jest.fn()} />);

      expect(screen.getByPlaceholderText('Seu nome')).toBeTruthy();
      expect(campo().props.value).toBe('Jorge');
    });

    it('repassa a digitação', () => {
      const aoDigitar = jest.fn();
      render(<Input onChangeText={aoDigitar} />);

      fireEvent.changeText(campo(), 'texto novo');

      expect(aoDigitar).toHaveBeenCalledWith('texto novo');
    });
  });
});
