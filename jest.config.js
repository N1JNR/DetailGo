module.exports = {
  preset: 'react-native',
  setupFiles: ['<rootDir>/jest.setup.js'],
  // gifted-charts-core vem junto com react-native-gifted-charts e é publicado
  // em ESM, mas o nome não casa com o padrão react-native-*.
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-.*|@react-native-firebase|@testing-library|gifted-charts-core|decode-uri-component)/)',
  ],
  modulePathIgnorePatterns: ['<rootDir>/.claude/worktrees'],
  // As Cloud Functions têm Jest e node_modules próprios, e rodam no job
  // "Testes das Cloud Functions". Sem ignorá-las aqui, os specs delas rodavam
  // duas vezes — e qualquer um que importasse firebase-admin quebrava, porque
  // essa dependência não existe no node_modules do app.
  testPathIgnorePatterns: [
    '<rootDir>/.claude/worktrees',
    '<rootDir>/firestore-tests',
    '<rootDir>/functions',
  ],
  watchPathIgnorePatterns: ['<rootDir>/.claude/worktrees'],
  // Cobertura do projeto inteiro (exclui specs, tipos e barrels).
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.spec.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.types.ts',
    // `*.types.ts` não casa com um arquivo chamado só `types.ts`, e
    // `src/app/types.ts` é só declaração de tipo: compila para nada, então
    // aparecia eternamente como 0% sem haver linha nenhuma para cobrir.
    '!src/**/types.ts',
    // Só declaram constantes de configuração. Testá-las seria afirmar que uma
    // string é igual a ela mesma.
    '!src/shared/config/secrets*.ts',
    '!src/**/index.ts',
  ],
  coverageReporters: ['text', 'text-summary', 'html'],
  // Ratchet: o CI falha se a cobertura regredir abaixo do piso atual. Só sobe —
  // ao adicionar testes, suba os números. Garante que nunca perdemos cobertura.
  // Ratchet: o piso só sobe. Deixamos ~1 ponto de folga sobre a cobertura real
  // para o CI não quebrar por variação mínima — mas não mais que isso, senão
  // dá para remover teste sem ninguém notar.
  // Cobertura em 15/10/2026: 96.12 stmts · 86.37 branch · 95.17 func · 97.30 lines
  coverageThreshold: {
    global: {
      statements: 96,
      branches: 88,
      functions: 96,
      lines: 97,
    },
  },
  // O padrão do Jest são 5s por teste, medidos numa máquina ociosa. O primeiro
  // teste do AppointmentScreen leva 547ms sozinho — mas com a suíte inteira em
  // paralelo mais a instrumentação de cobertura, já estourou os 5s e derrubou o
  // CI sem haver defeito nenhum no código.
  //
  // 15s não esconde travamento: um teste que de fato pendura continua falhando,
  // só que depois de 15s em vez de 5s. O que isto remove é a falha por disputa
  // de CPU, que não diz nada sobre o app.
  testTimeout: 15000,
};
