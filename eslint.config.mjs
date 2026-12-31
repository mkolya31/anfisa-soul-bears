import config from '@kolyach/eslint-config';

import ts from 'typescript-eslint';

export default [
  {
    ignores: [
      '.agents/**',
      '**/.next/**',
      '**/out/**',
      '**/next-env.d.ts',
      '**/payload-types.ts',
      '**/importMap.js',
      '**/migrations/**',
    ],
  },
  ...config,
  ...ts.configs.recommended,
  { ...config.at(-1), files: ['**/*.{ts,tsx}'] },
];
