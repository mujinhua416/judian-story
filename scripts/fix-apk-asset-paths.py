"""Normalize Windows aapt2 backslash asset names in an APK's local headers."""
import os
import sys
import zipfile


def main():
    src = sys.argv[1]
    tmp = src + '.assetfix'
    raw_before = open(src, 'rb').read()
    backslashes_before = raw_before.count(b'assets/www' + bytes([92]))
    count = 0
    with zipfile.ZipFile(src, 'r') as zin, zipfile.ZipFile(tmp, 'w') as zout:
        for info in zin.infolist():
            count += 1
            name = info.filename.replace('\\', '/')
            data = zin.read(info)
            zi = zipfile.ZipInfo(name, date_time=info.date_time)
            zi.compress_type = info.compress_type
            zi.external_attr = info.external_attr
            zi.internal_attr = info.internal_attr
            zi.create_system = info.create_system
            zi.flag_bits |= 0x800  # UTF-8 names
            zout.writestr(zi, data)
    os.replace(tmp, src)
    raw_after = open(src, 'rb').read()
    remaining = raw_after.count(b'assets/www' + bytes([92]))
    print(f'asset path fix: rewrote {count} zip entries; backslash asset paths {backslashes_before} -> {remaining}')
    if remaining:
        raise SystemExit('asset path fix failed: backslash paths remain')


if __name__ == '__main__':
    main()
