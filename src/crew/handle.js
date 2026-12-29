let crew = null

export const setCrew = (next) => { crew = next }
export const lendCursor = (el, act) => crew?.lend(el, act)
export const replay = () => crew?.start()
