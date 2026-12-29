import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const mobile = resolve(__dirname, '../../..');

const useOwnSources = `
const { dirname, join, relative } = require('node:path');
const source = join(__dirname, 'mobile/src');

function plugin({ types }) {
  const rewrite = (node, file) => {
    if (!node || !types.isStringLiteral(node) || !node.value.startsWith('@/')) return;
    const found = relative(dirname(file), join(source, node.value.slice(2)));
    node.value = found.startsWith('.') ? found : './' + found;
  };
  return {
    visitor: {
      Program(program, state) {
        program.traverse({
          ImportDeclaration: (path) => rewrite(path.node.source, state.filename),
          ExportNamedDeclaration: (path) => rewrite(path.node.source, state.filename),
          ExportAllDeclaration: (path) => rewrite(path.node.source, state.filename),
          CallExpression: (path) => rewrite(path.node.arguments[0], state.filename),
        });
      },
    },
  };
}

module.exports = { plugins: [plugin] };
`;

export function takeOldApp(commit: string) {
  const folder = join(mobile, '.old-app', `${commit}-${process.pid}`);
  mkdirSync(folder, { recursive: true });
  const archive = execFileSync('git', ['archive', commit, 'mobile/src'], {
    cwd: resolve(mobile, '..'),
    maxBuffer: 64 * 1024 * 1024,
  });
  execFileSync('tar', ['-x', '-C', folder], { input: archive });
  writeFileSync(join(folder, '.babelrc.js'), useOwnSources);
  return {
    load: <Loaded extends object>(path: string): Loaded =>
      jest.requireActual<Loaded>(join(folder, 'mobile/src', path)),
    remove: () => rmSync(folder, { recursive: true, force: true }),
  };
}
