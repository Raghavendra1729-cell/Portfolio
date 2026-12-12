// a random number from `least` up to `least + spread`
export const between = ([least, spread]: readonly [number, number]) => least + Math.random() * spread

// a random item of a list
export const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]
