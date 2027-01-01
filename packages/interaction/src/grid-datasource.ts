/**
 * Server-side DataGrid / DataTable data source with block-based LRU caching
 * and concurrent in-flight request deduplication.
 */

export type GridDataSourceRequest<Query = Record<string, unknown>> = {
  startRow: number
  endRow: number
  query?: Query
}

export type GridDataSourcePage<Row> = {
  rows: Row[]
  totalCount?: number
}

export type GridDataSourceOptions<Row, Query = Record<string, unknown>> = {
  fetchRange: (request: GridDataSourceRequest<Query>) => Promise<GridDataSourcePage<Row>>
  /** Rows per cache block. Default 100. */
  blockSize?: number
  /** Maximum cached blocks retained in LRU cache. Default 32. */
  maxCachedBlocks?: number
  /** Optional cache TTL in milliseconds. Omit for no expiration until invalidated. */
  ttlMs?: number
  /** Custom serializer for query cache keys. */
  serializeQuery?: (query: Query | undefined) => string
}

export type GridDataSourceStats = {
  cacheHits: number
  cacheMisses: number
  inflightDeduped: number
  cachedBlocks: number
}

export type GridDataSource<Row, Query = Record<string, unknown>> = {
  getRange(startRow: number, endRow: number, query?: Query): Promise<GridDataSourcePage<Row>>
  prefetch(startRow: number, endRow: number, query?: Query): Promise<void>
  invalidate(query?: Query): void
  getStats(): GridDataSourceStats
}

type CacheEntry<Row> = {
  rows: Row[]
  totalCount?: number
  storedAt: number
}

export function createGridDataSource<Row, Query = Record<string, unknown>>(
  options: GridDataSourceOptions<Row, Query>,
): GridDataSource<Row, Query> {
  const blockSize = Math.max(1, Math.floor(options.blockSize ?? 100))
  const maxCachedBlocks = Math.max(1, Math.floor(options.maxCachedBlocks ?? 32))
  const ttlMs = options.ttlMs
  const serializeQuery =
    options.serializeQuery ?? ((q: Query | undefined) => (q === undefined ? '' : JSON.stringify(q)))

  const cache = new Map<string, CacheEntry<Row>>()
  const inflight = new Map<string, Promise<CacheEntry<Row>>>()
  let cacheHits = 0
  let cacheMisses = 0
  let inflightDeduped = 0

  const makeKey = (queryKey: string, blockIndex: number) => `${queryKey}::${blockIndex}`

  const isFresh = (entry: CacheEntry<Row>): boolean => {
    if (ttlMs === undefined) return true
    return Date.now() - entry.storedAt <= ttlMs
  }

  const touchCache = (key: string, entry: CacheEntry<Row>) => {
    if (cache.has(key)) cache.delete(key)
    cache.set(key, entry)
    while (cache.size > maxCachedBlocks) {
      const oldest = cache.keys().next().value
      if (oldest === undefined) break
      cache.delete(oldest)
    }
  }

  const fetchBlock = async (blockIndex: number, query: Query | undefined, queryKey: string): Promise<CacheEntry<Row>> => {
    const key = makeKey(queryKey, blockIndex)
    const cached = cache.get(key)
    if (cached && isFresh(cached)) {
      cacheHits += 1
      touchCache(key, cached)
      return cached
    }

    const existing = inflight.get(key)
    if (existing) {
      inflightDeduped += 1
      return existing
    }

    cacheMisses += 1
    const startRow = blockIndex * blockSize
    const endRow = startRow + blockSize
    const promise = options
      .fetchRange({ startRow, endRow, query })
      .then(page => {
        const entry: CacheEntry<Row> = {
          rows: page.rows,
          totalCount: page.totalCount,
          storedAt: Date.now(),
        }
        touchCache(key, entry)
        return entry
      })
      .finally(() => {
        if (inflight.get(key) === promise) inflight.delete(key)
      })

    inflight.set(key, promise)
    return promise
  }

  const getRange = async (
    startRow: number,
    endRow: number,
    query?: Query,
  ): Promise<GridDataSourcePage<Row>> => {
    const safeStart = Math.max(0, Math.floor(startRow))
    const safeEnd = Math.max(safeStart, Math.floor(endRow))
    if (safeEnd === safeStart) return { rows: [] }

    const queryKey = serializeQuery(query)
    const firstBlock = Math.floor(safeStart / blockSize)
    const lastBlock = Math.floor((safeEnd - 1) / blockSize)

    const blockIndices: number[] = []
    for (let b = firstBlock; b <= lastBlock; b += 1) blockIndices.push(b)

    const blocks = await Promise.all(blockIndices.map(b => fetchBlock(b, query, queryKey)))

    const rows: Row[] = []
    let totalCount: number | undefined
    for (let i = 0; i < blocks.length; i += 1) {
      const block = blocks[i]!
      const blockStart = blockIndices[i]! * blockSize
      if (block.totalCount !== undefined) totalCount = block.totalCount
      const sliceFrom = Math.max(0, safeStart - blockStart)
      const sliceTo = Math.min(block.rows.length, safeEnd - blockStart)
      if (sliceFrom < sliceTo) {
        rows.push(...block.rows.slice(sliceFrom, sliceTo))
      }
    }

    return { rows, totalCount }
  }

  return {
    getRange,
    async prefetch(startRow, endRow, query) {
      await getRange(startRow, endRow, query)
    },
    invalidate(query) {
      if (query === undefined) {
        cache.clear()
        return
      }
      const prefix = `${serializeQuery(query)}::`
      for (const key of Array.from(cache.keys())) {
        if (key.startsWith(prefix)) cache.delete(key)
      }
    },
    getStats() {
      return {
        cacheHits,
        cacheMisses,
        inflightDeduped,
        cachedBlocks: cache.size,
      }
    },
  }
}
