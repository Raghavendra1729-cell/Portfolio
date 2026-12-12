// One small check that several modules need.

// True for {"a": 1}. False for null, a list, text or a number.
export const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
