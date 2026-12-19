import { setCtx } from './journals7.js';
import { make } from '../learning/journals.js';
const r = make('growth');
export const render = ctx => { setCtx(ctx); return r(ctx); };
