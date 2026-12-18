// Kept apart from index.ts: the Workers runtime refuses a module that exports anything but handlers.

/** More than the whole catalog would ever need, and it keeps a request small. */
export const MAX_IDS = 200
/** New lists one address can make in a UTC day. Editing a list doesn't count. */
export const MAX_NEW = 10
