import { build } from 'vite';
import { cp, mkdir, readFile, readdir, writeFile, rm, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projects = JSON.parse(await readFile(path.join(root, 'src/projects/projects.json'), 'utf8'));
const selected = new Set(process.argv.slice(2));
for (const id of selected) {
  if (!projects.some(project => project.type === 'static' && project.id === id)) throw new Error('Unknown static project: ' + id);
}
const registered = new Set(projects.filter(p => p.type === 'static').map(p => p.source));
for (const entry of await readdir(path.join(root, 'legacy-games'), { withFileTypes:true })) {
  if (entry.isDirectory() && !registered.has(entry.name)) throw new Error('Unregistered legacy project: ' + entry.name);
}
const staging = path.join(root, '.build-projects');
// Only this fixed, generated workspace directory is ever removed.
await rm(staging, { recursive: true, force: true });
await mkdir(staging, { recursive: true });
const exists = async file => access(file).then(() => true, () => false);
async function files(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git'].includes(entry.name)) continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await files(file)); else result.push(file);
  }
  return result;
}
for (const project of projects.filter(p => p.type === 'static' && (!selected.size || selected.has(p.id)))) {
  if (!/^[\w-]+$/.test(project.source) || !/^\/(games|tools|experiments)\/[\w-]+\/$/.test(project.path)) {
    throw new Error('Unsafe project path: ' + project.id);
  }
  const source = path.join(root, 'legacy-games', project.source);
  const destination = path.join(root, 'dist', project.path.slice(1));
  const workspace = path.join(staging, project.source);
  await cp(source, workspace, { recursive: true, filter: file => !['node_modules', 'dist', '.git'].includes(path.basename(file)) });
  if (await exists(path.join(source, 'package.json'))) {
    const alias = {};
    for (const [name, dependency] of Object.entries(project.dependencyAliases ?? {})) {
      if (!/^[\w-]+$/.test(name) || !/^[\w-]+$/.test(dependency)) throw new Error('Unsafe dependency alias');
      alias[name] = path.join(root, 'node_modules', dependency);
    }
    if (project.typecheck) {
      const config = path.join(workspace, 'tsconfig.integration.json');
      await writeFile(config, JSON.stringify({ extends:'./tsconfig.json', compilerOptions:{ paths:Object.fromEntries(Object.entries(alias).map(([name, target]) => [name, [target]])) } }, null, 2));
      execFileSync(process.execPath, [path.join(root, 'node_modules/typescript6/bin/tsc'), '--project', config], { stdio:'inherit' });
    }
    // HTML fragments in advertise use root-relative document resources at runtime.
    for (const file of await files(workspace)) {
      if (!file.endsWith('.html')) continue;
      let html = await readFile(file, 'utf8');
      html = html.replace(/href=["']\/vite.svg["']/g, 'href="' + '/web-hub/vite.svg' + '"');
      if (path.dirname(file) !== workspace) {
        html = html.replace(/((?:src|href)=["'])\.\/src\//g, '$1../src/');
        html = html.replace(/<head>/i, '<head><base href="/web-hub' + project.path + '">');
      }
      await writeFile(file, html);
    }
    // Explicit runtime entries keep vendor galleries and authored art previews
    // out of production without removing any of their source or Git history.
    const input = project.htmlEntries
      ? project.htmlEntries.map(entry => {
          if (typeof entry !== 'string' || !/^(?:[\w-]+\/)*[\w-]+\.html$/.test(entry)) throw new Error('Unsafe HTML entry: ' + entry);
          return path.join(workspace, entry);
        })
      : (await files(workspace)).filter(file => file.endsWith('.html'));
    for (const entry of input) if (!await exists(entry)) throw new Error('Missing HTML entry: ' + entry);
    await build({
      configFile: false, root: workspace, base: '/web-hub' + project.path,
      resolve: { alias },
      build: { outDir: destination, emptyOutDir: true, rollupOptions: { input } },
    });
  } else {
    await cp(workspace, destination, { recursive: true });
  }
  for (const notice of project.notices ?? []) {
    if (typeof notice !== 'string' || !/^(?:[\w-]+\/)*[\w.-]+$/.test(notice) || notice.split('/').some(part => part === '.' || part === '..')) throw new Error('Unsafe notice path');
    await mkdir(path.join(destination, 'licenses'), {recursive:true});
    await cp(path.join(source, notice), path.join(destination, 'licenses', path.basename(notice)));
  }
  // An old audio preload points to the root although its files are in effect/.
  if (project.source === 'Rhythm-Game') {
    for (const name of ['up', 'down', 'left', 'right']) {
      await cp(path.join(destination, 'effect', name + '.mp3'), path.join(destination, name + '.mp3'));
    }
  }
  // Copy standalone script omitted by Vite (plain script tags are not bundled).
  for (const file of await files(workspace)) {
    if (file.endsWith('.html')) continue;
    if (project.source === 'Study_record' && file.endsWith('.js')) {
      await cp(file, path.join(destination, path.relative(workspace, file)));
    }
  }
  console.log('Built ' + project.id + ' → /web-hub' + project.path);
}
