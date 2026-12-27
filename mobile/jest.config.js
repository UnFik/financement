const preset = require('jest-expo/jest-preset');

const scripts = '\\.[jt]sx?$';
const [babelJest, options] = preset.transform[scripts];

module.exports = {
  preset: 'jest-expo',
  maxWorkers: '50%',
  testTimeout: 20_000,
  transform: {
    [scripts]: [
      babelJest,
      { ...options, caller: { ...options.caller, supportsReactCompiler: true } },
    ],
  },
};
