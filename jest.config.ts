/**
 * Jest Configuration — Unit Tests
 * =================================
 * Jest is the default testing framework for NestJS.
 *
 * Key concepts:
 * - moduleFileExtensions: File types Jest should process
 * - rootDir: Base directory for resolving files
 * - testRegex: Pattern to find test files (*.spec.ts)
 * - transform: Use ts-jest to compile TypeScript before running tests
 * - moduleNameMapper: Maps path aliases (@/*) to actual paths
 * - coverageDirectory: Where to output coverage reports
 */
import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },

  // Map the @/* path alias so Jest can resolve imports like @/users/users.service
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },

  collectCoverageFrom: ['src/**/*.(t|j)s', '!src/main.ts', '!src/**/*.module.ts'],
  coverageDirectory: './coverage',
  testEnvironment: 'node',
};

export default config;
