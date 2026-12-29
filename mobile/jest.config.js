const preset = require('jest-expo/jest-preset');

const scripts = '\\.[jt]sx?$';
const [babelJest, options] = preset.transform[scripts];
const nativePackages = '(?!(';

module.exports = {
  preset: 'jest-expo',
  maxWorkers: '50%',
  setupFiles: ['<rootDir>/src/test/modal.ts'],
  testTimeout: 20_000,
  testPathIgnorePatterns: ['/node_modules/', '/\\.old-app/'],
  transformIgnorePatterns: preset.transformIgnorePatterns.map((pattern) =>
    pattern.replace(nativePackages, `${nativePackages}@noble|qr/|`),
  ),
  transform: {
    [scripts]: [
      babelJest,
      { ...options, caller: { ...options.caller, supportsReactCompiler: true } },
    ],
  },
};
