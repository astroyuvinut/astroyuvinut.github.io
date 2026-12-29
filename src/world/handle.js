import { createBatching } from './batching'

export const sim = createBatching()
let world = null
export const setWorld = (next) => { world = next }
export const pokeName = (x, y) => world?.poke(x, y)
export const setLinks = (state) => world?.sats.set(state)
