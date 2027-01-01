/**
 * Zero-dependency OOXML Excel (.xlsx) exporter and importer for DataGrid.
 * Uses standard PKZIP (STORE method 0 with IEEE 802.3 CRC-32) + SpreadsheetML XML,
 * preserving string, numeric, boolean, and empty cell types in both browsers and Node.js.
 */

export type GridXlsxCellValue = string | number | boolean | null | undefined

export type GridXlsxColumn = {
  id: string
  header: string
  type?: 'text' | 'number' | 'boolean' | 'select'
}

export type GridXlsxExportOptions = {
  sheetName?: string
  includeHeader?: boolean
}

export type GridXlsxParsedSheet = {
  headers: string[]
  rows: Array<Record<string, string | number | boolean>>
  matrix: Array<Array<string | number | boolean | null>>
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i += 1) {
    let c = i
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[i] = c >>> 0
  }
  return table
})()

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function columnIndexToLetters(index: number): string {
  let n = index + 1
  let out = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    out = String.fromCharCode(65 + rem) + out
    n = Math.floor((n - 1) / 26)
  }
  return out
}

function columnLettersToIndex(letters: string): number {
  let result = 0
  for (let i = 0; i < letters.length; i += 1) {
    result = result * 26 + (letters.charCodeAt(i) - 64)
  }
  return result - 1
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function unescapeXml(str: string): string {
  return str
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
}

function writeU16(view: DataView, offset: number, val: number) {
  view.setUint16(offset, val & 0xffff, true)
}

function writeU32(view: DataView, offset: number, val: number) {
  view.setUint32(offset, val >>> 0, true)
}

function buildZipStore(entries: Array<{ name: string; content: string }>): Uint8Array {
  const enc = new TextEncoder()
  const encoded = entries.map(e => ({
    nameBytes: enc.encode(e.name),
    dataBytes: enc.encode(e.content),
  }))

  let localTotal = 0
  let centralTotal = 0
  for (const item of encoded) {
    localTotal += 30 + item.nameBytes.length + item.dataBytes.length
    centralTotal += 46 + item.nameBytes.length
  }

  const out = new Uint8Array(localTotal + centralTotal + 22)
  const view = new DataView(out.buffer)
  const offsets: number[] = []
  let pos = 0

  for (const item of encoded) {
    offsets.push(pos)
    const checksum = crc32(item.dataBytes)
    writeU32(view, pos, 0x04034b50) // Local file header signature
    writeU16(view, pos + 4, 20) // Version needed
    writeU16(view, pos + 6, 0x0800) // UTF-8 flag
    writeU16(view, pos + 8, 0) // STORE
    writeU16(view, pos + 10, 0)
    writeU16(view, pos + 12, 0)
    writeU32(view, pos + 14, checksum)
    writeU32(view, pos + 18, item.dataBytes.length)
    writeU32(view, pos + 22, item.dataBytes.length)
    writeU16(view, pos + 26, item.nameBytes.length)
    writeU16(view, pos + 28, 0)
    out.set(item.nameBytes, pos + 30)
    out.set(item.dataBytes, pos + 30 + item.nameBytes.length)
    pos += 30 + item.nameBytes.length + item.dataBytes.length
  }

  const centralStart = pos
  for (let i = 0; i < encoded.length; i += 1) {
    const item = encoded[i]!
    const checksum = crc32(item.dataBytes)
    writeU32(view, pos, 0x02014b50) // Central directory header signature
    writeU16(view, pos + 4, 20)
    writeU16(view, pos + 6, 20)
    writeU16(view, pos + 8, 0x0800)
    writeU16(view, pos + 10, 0)
    writeU16(view, pos + 12, 0)
    writeU16(view, pos + 14, 0)
    writeU32(view, pos + 16, checksum)
    writeU32(view, pos + 20, item.dataBytes.length)
    writeU32(view, pos + 24, item.dataBytes.length)
    writeU16(view, pos + 28, item.nameBytes.length)
    writeU16(view, pos + 30, 0)
    writeU16(view, pos + 32, 0)
    writeU16(view, pos + 34, 0)
    writeU16(view, pos + 36, 0)
    writeU32(view, pos + 38, 0)
    writeU32(view, pos + 42, offsets[i]!)
    out.set(item.nameBytes, pos + 46)
    pos += 46 + item.nameBytes.length
  }

  const centralSize = pos - centralStart
  writeU32(view, pos, 0x06054b50) // End of central directory
  writeU16(view, pos + 4, 0)
  writeU16(view, pos + 6, 0)
  writeU16(view, pos + 8, encoded.length)
  writeU16(view, pos + 10, encoded.length)
  writeU32(view, pos + 12, centralSize)
  writeU32(view, pos + 16, centralStart)
  writeU16(view, pos + 20, 0)

  return out
}

function readZipStoreEntries(bytes: Uint8Array): Map<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const dec = new TextDecoder('utf-8')
  const files = new Map<string, string>()

  let eocdOffset = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i
      break
    }
  }
  if (eocdOffset < 0) throw new Error('Invalid XLSX archive: missing ZIP end-of-central-directory')

  const totalEntries = view.getUint16(eocdOffset + 10, true)
  let cdPos = view.getUint32(eocdOffset + 16, true)

  for (let i = 0; i < totalEntries; i += 1) {
    if (view.getUint32(cdPos, true) !== 0x02014b50) break
    const method = view.getUint16(cdPos + 10, true)
    const compSize = view.getUint32(cdPos + 20, true)
    const nameLen = view.getUint16(cdPos + 28, true)
    const extraLen = view.getUint16(cdPos + 30, true)
    const commentLen = view.getUint16(cdPos + 32, true)
    const localOffset = view.getUint32(cdPos + 42, true)
    const name = dec.decode(bytes.subarray(cdPos + 46, cdPos + 46 + nameLen))

    if (method === 0) {
      const localNameLen = view.getUint16(localOffset + 26, true)
      const localExtraLen = view.getUint16(localOffset + 28, true)
      const dataStart = localOffset + 30 + localNameLen + localExtraLen
      const content = dec.decode(bytes.subarray(dataStart, dataStart + compSize))
      files.set(name, content)
    }

    cdPos += 46 + nameLen + extraLen + commentLen
  }

  return files
}

function buildCellXml(ref: string, value: GridXlsxCellValue): string {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `<c r="${ref}"><v>${value}</v></c>`
  }
  if (typeof value === 'boolean') {
    return `<c r="${ref}" t="b"><v>${value ? 1 : 0}</v></c>`
  }
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value))}</t></is></c>`
}

/**
 * Exports DataGrid rows & columns into a valid OOXML `.xlsx` binary (`Uint8Array`).
 */
export function exportGridXLSX(
  rows: ReadonlyArray<Record<string, GridXlsxCellValue>>,
  columns: ReadonlyArray<GridXlsxColumn>,
  options?: GridXlsxExportOptions,
): Uint8Array {
  const sheetName = escapeXml((options?.sheetName ?? 'Sheet1').slice(0, 31) || 'Sheet1')
  const includeHeader = options?.includeHeader ?? true

  const xmlRows: string[] = []
  let rowNum = 1

  if (includeHeader) {
    const headerCells = columns
      .map((col, cIdx) => buildCellXml(`${columnIndexToLetters(cIdx)}${rowNum}`, col.header))
      .join('')
    xmlRows.push(`<row r="${rowNum}">${headerCells}</row>`)
    rowNum += 1
  }

  for (const row of rows) {
    const cellXml = columns
      .map((col, cIdx) => buildCellXml(`${columnIndexToLetters(cIdx)}${rowNum}`, row[col.id]))
      .filter(Boolean)
      .join('')
    xmlRows.push(`<row r="${rowNum}">${cellXml}</row>`)
    rowNum += 1
  }

  const sheetXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<sheetData>${xmlRows.join('')}</sheetData>` +
    `</worksheet>`

  const workbookXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets>` +
    `</workbook>`

  const workbookRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
    `</Relationships>`

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
    `</Types>`

  return buildZipStore([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: rootRelsXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { name: 'xl/worksheets/sheet1.xml', content: sheetXml },
  ])
}

/**
 * Parses an OOXML `.xlsx` binary (`Uint8Array`) exported by `exportGridXLSX` (or standard uncompressed
 * SpreadsheetML sheets) back into typed rows and matrix cells.
 */
export function parseGridXLSX(
  bytes: Uint8Array,
  columns?: ReadonlyArray<GridXlsxColumn>,
): GridXlsxParsedSheet {
  const files = readZipStoreEntries(bytes)
  const sheetXml = files.get('xl/worksheets/sheet1.xml')
  if (!sheetXml) {
    throw new Error('Invalid XLSX archive: missing xl/worksheets/sheet1.xml')
  }

  const sharedStringsXml = files.get('xl/sharedStrings.xml')
  const sharedStrings: string[] = []
  if (sharedStringsXml) {
    for (const m of sharedStringsXml.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
      const texts = Array.from(m[1]!.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)).map(t => unescapeXml(t[1] ?? ''))
      sharedStrings.push(texts.join(''))
    }
  }

  const matrix: Array<Array<string | number | boolean | null>> = []
  for (const rowMatch of sheetXml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const rowBody = rowMatch[1] ?? ''
    const rowCells: Array<string | number | boolean | null> = []
    for (const cellMatch of rowBody.matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
      const attrs = cellMatch[1] ?? ''
      const inner = cellMatch[2] ?? ''
      const refMatch = attrs.match(/\br="([A-Z]+)\d+"/)
      const colIdx = refMatch ? columnLettersToIndex(refMatch[1]!) : rowCells.length
      while (rowCells.length <= colIdx) rowCells.push(null)

      const typeMatch = attrs.match(/\bt="([^"]+)"/)
      const cellType = typeMatch?.[1]

      if (cellType === 'inlineStr') {
        const tMatch = inner.match(/<t[^>]*>([\s\S]*?)<\/t>/)
        rowCells[colIdx] = tMatch ? unescapeXml(tMatch[1] ?? '') : ''
      } else if (cellType === 's') {
        const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/)
        const idx = vMatch ? Number(vMatch[1]) : -1
        rowCells[colIdx] = sharedStrings[idx] ?? ''
      } else if (cellType === 'b') {
        const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/)
        rowCells[colIdx] = vMatch?.[1]?.trim() === '1'
      } else {
        const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/)
        if (vMatch) {
          const num = Number(vMatch[1])
          rowCells[colIdx] = Number.isFinite(num) ? num : unescapeXml(vMatch[1] ?? '')
        }
      }
    }
    matrix.push(rowCells)
  }

  const headerRow = matrix[0] ?? []
  const headers = headerRow.map((h, i) => (h === null || h === undefined ? `col_${i + 1}` : String(h)))
  const dataMatrix = matrix.slice(1)

  const rows: Array<Record<string, string | number | boolean>> = dataMatrix.map((cells, rIdx) => {
    const rec: Record<string, string | number | boolean> = { id: `xlsx-${rIdx + 1}` }
    const colCount = columns ? columns.length : headers.length
    for (let c = 0; c < colCount; c += 1) {
      const col = columns?.[c]
      const key = col ? col.id : (headers[c] ?? `col_${c + 1}`)
      const raw = cells[c]
      if (raw === null || raw === undefined) {
        rec[key] = col?.type === 'number' ? 0 : col?.type === 'boolean' ? false : ''
      } else if (col?.type === 'number') {
        rec[key] = typeof raw === 'number' ? raw : Number(raw) || 0
      } else if (col?.type === 'boolean') {
        rec[key] = typeof raw === 'boolean' ? raw : String(raw).toLowerCase() === 'true' || raw === 1
      } else {
        rec[key] = raw
      }
    }
    return rec
  })

  return { headers, rows, matrix }
}
