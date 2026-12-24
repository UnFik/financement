const path = require('node:path');

const sourceRoot = path.join(__dirname, '..', 'src');

const LAYERS = {
  app: ['features', 'components', 'hooks', 'theme', 'i18n'],
  features: ['components', 'hooks', 'data', 'domain', 'theme', 'i18n'],
  components: ['hooks', 'domain', 'theme', 'i18n'],
  hooks: ['data', 'domain', 'theme', 'i18n'],
  data: ['domain'],
  domain: [],
  i18n: [],
  theme: [],
  test: ['app', 'features', 'components', 'hooks', 'data', 'domain', 'i18n', 'theme'],
};

const TEST_FILE = /\.test\.tsx?$/;

function packageIsAllowed(layer, name, isTest) {
  if (isTest || layer === 'test') return true;
  if (layer === 'domain') return false;
  if (name === 'expo-sqlite' || name.startsWith('expo-sqlite/')) return layer === 'data';
  return !name.startsWith('node:') && !name.startsWith('@testing-library/');
}

module.exports = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      place: 'Put this file in a layer folder of docs/architecture.md.',
      parent: "Import with '@/'. Do not import with '../'.",
      layer: "The layer '{{from}}' must not import from '{{to}}'. See docs/architecture.md.",
      feature:
        "The feature '{{from}}' must not import from the feature '{{to}}'. Move the common part to components, hooks or domain.",
      package: "The layer '{{from}}' must not import the package '{{name}}'.",
    },
  },
  create(context) {
    const file = path.relative(sourceRoot, context.filename);
    if (file.startsWith('..') || path.isAbsolute(file)) return {};

    const [layer, ...rest] = file.split(path.sep);
    const depth = layer === 'features' ? 2 : 1;
    if (!Object.hasOwn(LAYERS, layer) || rest.length < depth) {
      return { Program: (node) => context.report({ node, messageId: 'place' }) };
    }

    const isTest = TEST_FILE.test(file);
    const allowed = isTest ? [...LAYERS[layer], 'test'] : LAYERS[layer];

    function check(source) {
      if (typeof source?.value !== 'string') return;
      const name = source.value;

      if (name.split('/').includes('..')) {
        context.report({ node: source, messageId: 'parent' });
        return;
      }
      if (name.startsWith('.')) return;
      if (!name.startsWith('@/')) {
        if (!packageIsAllowed(layer, name, isTest)) {
          context.report({ node: source, messageId: 'package', data: { from: layer, name } });
        }
        return;
      }

      const [, to, feature] = name.split('/');
      if (to !== layer) {
        if (!allowed.includes(to)) {
          context.report({ node: source, messageId: 'layer', data: { from: layer, to } });
        }
      } else if (layer === 'features' && feature !== rest[0]) {
        context.report({
          node: source,
          messageId: 'feature',
          data: { from: rest[0], to: feature },
        });
      }
    }

    return {
      ImportDeclaration: (node) => check(node.source),
      ExportNamedDeclaration: (node) => check(node.source),
      ExportAllDeclaration: (node) => check(node.source),
      ImportExpression: (node) => check(node.source),
      TSImportType: (node) => check(node.source),
      TSExternalModuleReference: (node) => check(node.expression),
      'CallExpression[callee.name="require"]': (node) => check(node.arguments[0]),
    };
  },
};
