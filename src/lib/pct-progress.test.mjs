import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computePctProgress, snapMiles, snapMilesStrict } from './pct-progress.js'

const OPTS = { token: 't', tileset: 'user.tileset', radius: 500 }
const COORDS = [
	[-120.1, 38.1],
	[-120.2, 38.2],
	[-120.3, 38.3],
]

// Swap global fetch for the duration of `fn`, recording every URL requested.
const withFetch = async (impl, fn) => {
	const real = globalThis.fetch
	const calls = []
	globalThis.fetch = async url => {
		calls.push(String(url))
		return impl(String(url))
	}
	try {
		return await fn(calls)
	} finally {
		globalThis.fetch = real
	}
}

const mileResponse = mile => ({ ok: true, status: 200, json: async () => ({ features: mile == null ? [] : [{ properties: { Mile: mile } }] }) })

test('computePctProgress snaps through an injected snap function, not Tilequery', async () => {
	await withFetch(
		() => {
			throw new Error('fetch must not be called when snap is injected')
		},
		async calls => {
			const seen = []
			const progress = await computePctProgress(COORDS, {
				...OPTS,
				bridgeMaxMiles: 5,
				total: 2662,
				snap: async (coords, opts) => {
					seen.push({ coords, opts })
					return [1000, 1002, 1004]
				},
			})
			assert.equal(calls.length, 0)
			assert.equal(seen.length, 1)
			assert.deepEqual(seen[0].coords, COORDS)
			assert.deepEqual(seen[0].opts, OPTS)
			assert.equal(progress.byYear['2026'], 4)
			assert.equal(progress.currentMile, 1004)
			assert.equal(progress.furthestMile, 1004)
		}
	)
})

test('computePctProgress still snaps via Tilequery by default, one lookup per vertex', async () => {
	await withFetch(
		() => mileResponse(1000),
		async calls => {
			const progress = await computePctProgress(COORDS, { ...OPTS, bridgeMaxMiles: 5, total: 2662 })
			assert.equal(calls.length, COORDS.length)
			assert.equal(progress.currentMile, 1000)
		}
	)
})

test('snapMiles maps a failed lookup to null (off trail and failure look alike)', async () => {
	await withFetch(
		url => (url.includes('-120.2,38.2') ? { ok: false, status: 429 } : mileResponse(1000)),
		async () => {
			assert.deepEqual(await snapMiles(COORDS, OPTS), [1000, null, 1000])
		}
	)
})

test('snapMilesStrict rejects on a failed lookup so a cache never stores it', async () => {
	await withFetch(
		url => (url.includes('-120.2,38.2') ? { ok: false, status: 429 } : mileResponse(1000)),
		async () => {
			await assert.rejects(snapMilesStrict(COORDS, OPTS), /429/)
		}
	)
})

test('snapMilesStrict keeps a genuine off-trail vertex as null', async () => {
	await withFetch(
		url => mileResponse(url.includes('-120.2,38.2') ? null : 1000),
		async () => {
			assert.deepEqual(await snapMilesStrict(COORDS, OPTS), [1000, null, 1000])
		}
	)
})
