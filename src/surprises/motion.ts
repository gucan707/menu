export type PinPhoto = (key: string, dish: HTMLElement) => void

export const clamp = (x: number) => Math.max(0, Math.min(x, 1))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

// The duration is in milliseconds. Returning false stops a scene early.
export type Scene = {
  draw: (ms: number) => boolean
}
