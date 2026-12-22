import { initStore, store } from './lib/store.js';
import { onTouch } from './lib/dom.js';
import { installFx } from './lib/fx.js';
await initStore();                                  // load the saved family data before anything draws
const { render } = await import('./shell.js');
onTouch(() => store.save());
installFx();
render();
