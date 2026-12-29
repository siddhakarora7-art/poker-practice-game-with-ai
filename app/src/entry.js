import { start } from './native.js';
start().then(() => import('../../js/main.js'));
