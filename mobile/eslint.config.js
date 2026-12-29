const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierRecommended = require('eslint-plugin-prettier/recommended');
const layers = require('./lint/layers');
const noComments = require('./lint/no-comments');

const EFFECT = '/^use\\w*Effect$/';
const EFFECT_MESSAGE = 'Put effects in src/hooks. Calculate the value or use the event handler.';
const PUSH_RULE = {
  selector: 'MemberExpression[object.name="router"][property.name="push"]',
  message: 'Use router.navigate. It opens a page one time after two fast taps.',
};

module.exports = defineConfig([
  globalIgnores(['.expo/*', '.old-app/*', 'coverage/*', 'dist/*', 'expo-env.d.ts']),
  expoConfig,
  prettierRecommended,
  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    plugins: { local: { rules: { layers, 'no-comments': noComments } } },
    rules: { 'local/layers': 'error', 'local/no-comments': 'error' },
  },
  {
    files: ['*.js', 'lint/*.js'],
    languageOptions: { globals: { __dirname: 'readonly' } },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: __dirname } },
    rules: {
      'no-console': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  {
    files: ['src/hooks/**'],
    rules: { 'no-restricted-syntax': ['error', PUSH_RULE] },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/hooks/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        PUSH_RULE,
        { selector: `ImportSpecifier[imported.name=${EFFECT}]`, message: EFFECT_MESSAGE },
        { selector: `MemberExpression[property.name=${EFFECT}]`, message: EFFECT_MESSAGE },
        { selector: `MemberExpression[property.value=${EFFECT}]`, message: EFFECT_MESSAGE },
        { selector: `ObjectPattern > Property[key.name=${EFFECT}]`, message: EFFECT_MESSAGE },
      ],
    },
  },
]);
