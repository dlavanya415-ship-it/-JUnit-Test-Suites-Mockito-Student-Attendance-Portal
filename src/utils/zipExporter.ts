import { PROJECT_FILES } from '../data/projectCatalog';

// Standard CRC-32 lookup table for valid ZIP archives
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU16(target: Uint8Array, offset: number, value: number): void {
  target[offset] = value & 0xff;
  target[offset + 1] = (value >>> 8) & 0xff;
}

function writeU32(target: Uint8Array, offset: number, value: number): void {
  target[offset] = value & 0xff;
  target[offset + 1] = (value >>> 8) & 0xff;
  target[offset + 2] = (value >>> 16) & 0xff;
  target[offset + 3] = (value >>> 24) & 0xff;
}

/**
 * Generates an authentic, uncompressed PKZIP archive containing every file
 * in the Spring Boot / Maven project with Unix executable bits preserved for run.sh.
 */
export function buildProjectZipBlob(): Blob {
  const encoder = new TextEncoder();
  const rootPrefix = 'student-attendance-portal/';
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of PROJECT_FILES) {
    const nameBytes = encoder.encode(rootPrefix + file.path);
    const dataBytes = encoder.encode(file.content);
    const checksum = crc32(dataBytes);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    writeU32(localHeader, 0, 0x04034b50); // signature
    writeU16(localHeader, 4, 20); // version needed
    writeU16(localHeader, 6, 0x0800); // UTF-8 flag
    writeU16(localHeader, 8, 0); // STORE (uncompressed)
    writeU16(localHeader, 10, 0); // mod time
    writeU16(localHeader, 12, 0x5d9a); // mod date
    writeU32(localHeader, 14, checksum);
    writeU32(localHeader, 18, dataBytes.length);
    writeU32(localHeader, 22, dataBytes.length);
    writeU16(localHeader, 26, nameBytes.length);
    writeU16(localHeader, 28, 0); // extra length
    localHeader.set(nameBytes, 30);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    writeU32(centralHeader, 0, 0x02014b50); // signature
    writeU16(centralHeader, 4, 0x0314); // made by Unix (3), version 2.0
    writeU16(centralHeader, 6, 20); // version needed
    writeU16(centralHeader, 8, 0x0800); // UTF-8 flag
    writeU16(centralHeader, 10, 0); // STORE
    writeU16(centralHeader, 12, 0);
    writeU16(centralHeader, 14, 0x5d9a);
    writeU32(centralHeader, 16, checksum);
    writeU32(centralHeader, 20, dataBytes.length);
    writeU32(centralHeader, 24, dataBytes.length);
    writeU16(centralHeader, 28, nameBytes.length);
    writeU16(centralHeader, 30, 0);
    writeU16(centralHeader, 32, 0);
    writeU16(centralHeader, 34, 0);
    writeU16(centralHeader, 36, 0);
    // Preserve Unix permissions (0755 for run.sh, 0644 for all other files)
    const unixMode = file.executable ? 0o100755 : 0o100644;
    writeU32(centralHeader, 38, (unixMode << 16) >>> 0);
    writeU32(centralHeader, 42, offset);
    centralHeader.set(nameBytes, 46);

    localParts.push(localHeader, dataBytes);
    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) {
    centralSize += part.length;
  }

  const endRecord = new Uint8Array(22);
  writeU32(endRecord, 0, 0x06054b50);
  writeU16(endRecord, 4, 0);
  writeU16(endRecord, 6, 0);
  writeU16(endRecord, 8, PROJECT_FILES.length);
  writeU16(endRecord, 10, PROJECT_FILES.length);
  writeU32(endRecord, 12, centralSize);
  writeU32(endRecord, 16, offset);
  writeU16(endRecord, 20, 0);

  return new Blob([...localParts, ...centralParts, endRecord] as BlobPart[], {
    type: 'application/zip',
  });
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
