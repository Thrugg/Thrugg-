/* Hub — N points spread evenly over the Earth, as [longitude, latitude]: a spiral that turns by the golden angle. */
export const N = 9000;
export const at = i => [((i * 137.50776405003785) % 360) - 180, Math.asin(1 - (2 * i + 1) / N) * 180 / Math.PI];
