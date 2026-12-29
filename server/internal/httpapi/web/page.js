export const token = location.hash.slice(1);

export function show(name) {
  for (const part of document.querySelectorAll('[data-part]')) {
    part.hidden = part.dataset.part !== name;
  }
}

export async function send(path) {
  show('waiting');
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    if (response.ok) {
      show('good');
    } else if (response.status === 404) {
      show('bad');
    } else {
      show('failed');
    }
  } catch {
    show('failed');
  }
}
