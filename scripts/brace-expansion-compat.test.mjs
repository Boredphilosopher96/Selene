import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const requireFromBunPackage = (identifier) =>
  createRequire(resolve(root, 'node_modules', '.bun', identifier, 'node_modules', 'package.json'));

describe('brace-expansion security override compatibility', () => {
  it('keeps the fixed package callable for legacy CommonJS minimatch consumers', () => {
    const expansion = requireFromBunPackage('brace-expansion@5.0.12')('brace-expansion');
    const minimatch = requireFromBunPackage('minimatch@11.0.21')('minimatch');

    expect(typeof expansion).toBe('function');
    expect(expansion.expand).toBe(expansion);
    expect(expansion('assets/{main,preload}.{js,cjs}')).toEqual([
      'assets/main.js',
      'assets/main.cjs',
      'assets/preload.js',
      'assets/preload.cjs'
    ]);
    // dir-compare, filelist and @electron/asar 3 call the module itself; newer consumers use names.
    expect(minimatch('assets/main.js', 'assets/*.{js,cjs}')).toBe(true);
    expect(minimatch('assets/main.ts', 'assets/*.{js,cjs}')).toBe(false);
    expect(minimatch.match(['a.js', 'b.ts'], '*.js', {})).toEqual(['a.js']);
    expect(minimatch.minimatch('nested/native.node', '*.node', { matchBase: true })).toBe(true);
    expect(new minimatch.Minimatch('**/*', { dot: true }).match('a/.b')).toBe(true);
  });

  it('keeps legacy glob 7 matching correct on the minimatch 11 override', async () => {
    const glob = requireFromBunPackage('glob@7.2.3')('glob');
    const directory = await mkdtemp(resolve(tmpdir(), 'selene-glob-compat-'));
    try {
      await mkdir(resolve(directory, 'nested'));
      await Promise.all(
        ['a.js', 'b.ts', '.hidden.js', 'nested/c.js'].map((file) =>
          writeFile(resolve(directory, file), '')
        )
      );
      const run = (pattern, options) =>
        new Promise((done, fail) =>
          glob(pattern, { cwd: directory, ...options }, (error, files) =>
            error ? fail(error) : done(files.toSorted())
          )
        );
      const cases = [
        ['*.js', {}, ['a.js']],
        ['*.js', { dot: true }, ['.hidden.js', 'a.js']],
        ['**/*.{js,ts}', {}, ['a.js', 'b.ts', 'nested/c.js']],
        ['*', { ignore: '*.ts' }, ['a.js', 'nested']]
      ];
      await Promise.all(
        cases.map(async ([pattern, options, expected]) => {
          expect(glob.sync(pattern, { cwd: directory, ...options }).toSorted()).toEqual(expected);
          await expect(run(pattern, options)).resolves.toEqual(expected);
        })
      );
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('keeps current glob behavior and records only the fixed brace-expansion version', async () => {
    const [glob, lockfile, manifest, compatibilityPatch] = await Promise.all([
      Promise.resolve(requireFromBunPackage('glob@14.0.9')('glob')),
      readFile(resolve(root, 'bun.lock'), 'utf8'),
      readFile(resolve(root, 'package.json'), 'utf8').then(JSON.parse),
      readFile(resolve(root, 'patches', 'brace-expansion@5.0.12.patch'), 'utf8')
    ]);

    expect(glob.globSync('scripts/*-compat.test.mjs', { cwd: root })).toContain(
      'scripts/brace-expansion-compat.test.mjs'
    );
    expect(manifest.overrides['brace-expansion']).toBe('5.0.12');
    expect(lockfile).toContain('brace-expansion@5.0.12');
    expect(lockfile).not.toContain('brace-expansion@1.1.16');
    expect(lockfile).not.toContain('brace-expansion@2.1.2');
    expect(compatibilityPatch).toContain('module.exports = callableExpand');
  });
});
