import { send } from '/web/page.js';

const prove = () => send('/v1/email-proofs');

document.getElementById('again').addEventListener('click', prove);
addEventListener('hashchange', () => location.reload());
prove();
