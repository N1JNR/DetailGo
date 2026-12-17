import React from 'react';
import { render, screen } from '@testing-library/react-native';
import Svg, { Stop } from 'react-native-svg';

import PremiumStar from './PremiumStar';

/**
 * O componente é desenho: dois conjuntos de paths fixos, escolhidos por `light`.
 * O que vale testar é o que tem decisão — o ramo claro/escuro e o tamanho. Os
 * paths em si não têm comportamento, e asserção sobre coordenada de SVG quebra
 * a cada ajuste visual sem nunca ter pegado um defeito.
 *
 * Distingo as variantes pelos ids de gradiente, que o próprio componente usa
 * para separar os dois desenhos (`goldDL`/`bgL` no claro).
 */
function idsDeGradiente(): string[] {
  return screen.UNSAFE_getAllByType(Stop).map(s => String(s.props.stopColor));
}

const raiz = () => screen.UNSAFE_getAllByType(Svg)[0];

describe('PremiumStar', () => {
  describe('tamanho', () => {
    it('usa 16 quando ninguém pede tamanho', () => {
      render(<PremiumStar />);

      expect(raiz().props.width).toBe(16);
      expect(raiz().props.height).toBe(16);
    });

    it('respeita o tamanho pedido', () => {
      render(<PremiumStar size={48} />);

      expect(raiz().props.width).toBe(48);
      expect(raiz().props.height).toBe(48);
    });

    it('aplica o mesmo tamanho na variante clara', () => {
      render(<PremiumStar size={32} light />);

      expect(raiz().props.width).toBe(32);
      expect(raiz().props.height).toBe(32);
    });
  });

  describe('variantes', () => {
    it('desenha a versão escura por padrão', () => {
      render(<PremiumStar />);

      // O fundo branco só existe na variante clara.
      expect(idsDeGradiente()).not.toContain('#FFFFFF');
    });

    it('desenha a versão clara quando pedida', () => {
      render(<PremiumStar light />);

      expect(idsDeGradiente()).toContain('#FFFFFF');
    });

    // As duas variantes têm que ser desenhos diferentes de verdade — se um dia
    // alguém apagar o ramo do `if (light)`, este teste cai.
    it('as duas variantes são desenhos distintos', () => {
      render(<PremiumStar />);
      const escura = idsDeGradiente().join(',');

      screen.unmount();
      render(<PremiumStar light />);
      const clara = idsDeGradiente().join(',');

      expect(clara).not.toBe(escura);
    });
  });
});
