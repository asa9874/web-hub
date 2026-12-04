"""Check portable handoff links, local skills and runtime asset paths with the standard library."""
import json
import re
import struct
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent


def main():
    errors = []
    skills = sorted((ROOT/'.agents/skills').glob('*/SKILL.md'))
    documents = [ROOT/'AGENTS.md', ROOT/'README.md', *sorted((ROOT/'docs/codex').glob('*.md')), *skills]
    required = ['AGENTS.md', 'docs/codex/README.md', 'docs/codex/CURRENT_STATE.md',
                'docs/codex/SETUP.md', 'docs/codex/ASSETS.md', 'docs/codex/ARCHITECTURE.md',
                'docs/codex/DECISIONS.md', 'docs/codex/SKILLS.md', 'docs/codex/CHANGELOG.md',
                'tools/sprite_pipeline.py', 'package-lock.json']
    names = ['seolwol-phaser', 'seolwol-game-ui', 'seolwol-imagegen', 'seolwol-sprite-pipeline',
             'seolwol-playtest', 'seolwol-pixelfx']
    required += [f'.agents/skills/{name}/SKILL.md' for name in names]
    for path in required:
        if not (ROOT/path).is_file():
            errors.append(f'missing required file: {path}')
    links = 0
    for document in documents:
        if not document.is_file():
            continue
        content = document.read_text(encoding='utf-8')
        for match in re.finditer(r'!?\[[^\]]*\]\((?:<([^>]+)>|([^\s)]+))(?:\s+"[^"]*")?\)', content):
            target = match[1] or match[2]
            if re.match(r'^(?:https?://|mailto:|#)', target):
                continue
            if re.match(r'^(?:[A-Za-z]:|/)', target):
                errors.append(f'nonportable absolute link: {document.relative_to(ROOT)} -> {target}')
                continue
            path = unquote(target.split('#')[0].split('?')[0])
            links += 1
            if not (document.parent/path).exists():
                errors.append(f'broken link: {document.relative_to(ROOT)} -> {target}')
    for skill in skills:
        content = skill.read_text(encoding='utf-8')
        header = re.match(r'^---\n(.*?)\n---\n', content, re.S)
        if not header:
            errors.append(f'no frontmatter: {skill.relative_to(ROOT)}')
            continue
        fields = dict(re.findall(r'^(name|description):\s*(.+)$', header[1], re.M))
        if fields.get('name') != skill.parent.name or not fields.get('description'):
            errors.append(f'invalid skill identity: {skill.relative_to(ROOT)}')
        if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', fields.get('name', '')):
            errors.append(f'invalid skill name: {skill.relative_to(ROOT)}')
    runtime_imports, metadata_files = 0, set()
    for source in (ROOT/'src').rglob('*.ts'):
        content = source.read_text(encoding='utf-8')
        for target in re.findall(r'(?:from\s*|import\s*)[\'"]([^\'"]+)[\'"]', content):
            if not target.startswith('.'):
                continue
            path = (source.parent/target.split('?')[0]).resolve()
            runtime_imports += 1
            if not path.is_relative_to(ROOT):
                errors.append(f'runtime dependency outside workspace: {source.relative_to(ROOT)} -> {target}')
            elif not path.is_file():
                errors.append(f'missing runtime dependency: {source.relative_to(ROOT)} -> {target}')
            elif path.suffix == '.json':
                metadata_files.add(path)
    for path in metadata_files:
        data = json.loads(path.read_text(encoding='utf-8'))
        if not isinstance(data, dict) or 'frameCount' not in data or 'image' not in data:
            continue
        image = path.parent/data['image']
        if not image.is_file():
            errors.append(f'metadata image missing: {path.relative_to(ROOT)} -> {data["image"]}')
            continue
        with image.open('rb') as stream:
            header = stream.read(24)
        if header[:8] != b'\x89PNG\r\n\x1a\n':
            errors.append(f'not a PNG sprite sheet: {image.relative_to(ROOT)}')
            continue
        width, height = struct.unpack('>II', header[16:24])
        columns = data.get('columns', data['frameCount'])
        rows = (data['frameCount']+columns-1)//columns
        if (width, height) != (data['frameWidth']*columns, data['frameHeight']*rows):
            errors.append(f'sheet dimensions differ from metadata: {path.relative_to(ROOT)}')
        if 'frames' in data and len(data['frames']) != data['frameCount']:
            errors.append(f'frame count differs from metadata: {path.relative_to(ROOT)}')
    print(json.dumps({'documents': len(documents), 'localLinks': links, 'skills': len(skills),
                      'runtimeImports': runtime_imports, 'metadataFiles': len(metadata_files), 'errors': errors}, ensure_ascii=False, indent=2))
    raise SystemExit(1 if errors else 0)


if __name__ == '__main__':
    main()
