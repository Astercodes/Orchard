import { render } from './shell.js';
import { onTouch } from './lib/dom.js';
import { installFx } from './lib/fx.js';
import { store } from './lib/store.js';
onTouch(() => store.save());
installFx();
render();
