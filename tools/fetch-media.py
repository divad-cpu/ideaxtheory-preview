#!/usr/bin/env python3
"""Restore public source media, checking every byte against the reviewed manifest."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import re
import urllib.request


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--manifest', type=Path, default=Path(__file__).with_name('media-manifest.json'))
    parser.add_argument('--destination', type=Path, default=Path(__file__).resolve().parents[1] / 'source-snapshot/original-media')
    args = parser.parse_args()
    files = json.loads(args.manifest.read_text(encoding='utf-8'))['files']
    args.destination.mkdir(parents=True, exist_ok=True)

    def restore(item):
        name = item['filename']
        if not re.fullmatch(r'[\w.~-]+', name) or name in ('.', '..'):
            raise ValueError('Unsafe media name')
        target = args.destination / name
        if target.is_symlink():
            raise ValueError('Media target is a symlink')

        def verified(path):
            return (path.is_file() and path.stat().st_size == item['size']
                    and hashlib.sha256(path.read_bytes()).hexdigest() == item['sha256'])

        if verified(target):
            return name
        # Write separately: a failed transfer cannot replace a good archived file.
        temporary = target.with_name(name + '.download')
        try:
            request = urllib.request.Request(item['url'], headers={'User-Agent': 'IdeaXTheory-media-preservation/1.0'})
            with urllib.request.urlopen(request, timeout=120) as response, temporary.open('wb') as out:
                total = 0
                while chunk := response.read(1024 * 1024):
                    total += len(chunk)
                    if total > item['size']:
                        raise ValueError('Download exceeds recorded size: ' + name)
                    out.write(chunk)
            if not verified(temporary):
                raise ValueError('Media size or SHA-256 mismatch: ' + name)
            temporary.replace(target)
        finally:
            temporary.unlink(missing_ok=True)
        return name

    with ThreadPoolExecutor(max_workers=4) as pool:
        for name in pool.map(restore, files):
            print('Verified ' + name, flush=True)
    print(f'Verified {len(files)} media files.')


if __name__ == '__main__':
    main()
