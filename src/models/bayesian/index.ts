import { counts, norm } from "../frequency";
export const posterior = (x: number[], alpha = 1) => norm(counts(x, alpha));
