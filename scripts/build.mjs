import {build} from 'esbuild';
import {appendFile, readFile} from 'node:fs/promises';

await build({
  entryPoints: ['src/main.ts'],
  outfile: 'public/app.js',
  bundle: true,
  minify: true,
  legalComments: 'linked',
  format: 'esm',
  target: 'es2022',
  tsconfigRaw: {compilerOptions: {experimentalDecorators: true}},
  define: {ngDevMode: 'false'},
});

for (const [name, file] of [['Angular', '@angular/core/LICENSE'], ['RxJS', 'rxjs/LICENSE.txt'], ['tslib', 'tslib/LICENSE.txt']]) {
  const license = await readFile(`node_modules/${file}`, 'utf8');
  await appendFile('public/app.js.LEGAL.txt', `\n${name}\n${license}\n`);
}
