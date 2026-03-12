/**
 * ESLint Configuration for NestJS
 * --------------------------------
 * ESLint is a static analysis tool that finds and fixes problems in JavaScript/TypeScript.
 * This configuration extends the standard NestJS setup with TypeScript-specific rules.
 *
 * Key concepts:
 * - Parser: @typescript-eslint/parser enables ESLint to understand TypeScript syntax
 * - Plugins: Add extra rules (e.g., @typescript-eslint adds TS-specific rules)
 * - Extends: Inherit rule sets from popular configurations
 * - Rules: Override specific rules for your project's needs
 */
module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: ['tsconfig.json', 'tsconfig.test.json'],
    tsconfigRootDir: __dirname,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint/eslint-plugin'],
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:prettier/recommended',
  ],
  root: true,
  env: {
    node: true,
    jest: true,
  },
  ignorePatterns: ['.eslintrc.js'],
  rules: {
    /* Allow explicit 'any' — sometimes needed for decorators and dynamic types */
    '@typescript-eslint/no-explicit-any': 'warn',

    /* Require return types on functions — helps with API documentation */
    '@typescript-eslint/explicit-function-return-type': 'off',

    /* Allow empty functions — useful for interface implementations */
    '@typescript-eslint/no-empty-function': 'warn',

    /* Warn on unused variables, but allow underscore-prefixed ones */
    '@typescript-eslint/no-unused-vars': [
      'warn',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
    ],
  },
};
