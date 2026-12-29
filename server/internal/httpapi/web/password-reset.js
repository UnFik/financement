import { send, token } from '/web/page.js';

const check = () => send('/v1/password-resets/check');

document.getElementById('open').href = `financement://password-reset#${encodeURIComponent(token)}`;
document.getElementById('again').addEventListener('click', check);
addEventListener('hashchange', () => location.reload());
check();
