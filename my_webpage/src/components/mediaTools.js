// Shared helpers for the in-app composers (Magazine now, Portfolio next).
// Everything here runs in the browser. Nothing is ever uploaded anywhere.

export function formatBytes(n) {
  if (!Number.isFinite(n) || n <= 0) return '0 KB';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

// 'My Big Shoot!' -> 'my-big-shoot'.  loose = keep a trailing hyphen while typing.
export function slugify(s, loose = false) {
  let out = String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-');
  if (!loose) out = out.replace(/^-+|-+$/g, '');
  return out.slice(0, 60);
}

export function fileExt(name) {
  const s = String(name || '');
  return s.includes('.') ? s.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') : '';
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

async function decodeImage(file) {
  try {
    // honours the camera's rotation flag, so portrait phone photos stay upright
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    return { src: bmp, width: bmp.width, height: bmp.height, done: () => bmp.close && bmp.close() };
  } catch (err) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch (e) {
      URL.revokeObjectURL(url);
      throw new Error('This browser could not read that image. Try a JPEG or PNG.');
    }
    return {
      src: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      done: () => URL.revokeObjectURL(url),
    };
  }
}

// Resizes to maxEdge on the long side and re-encodes.
// Re-encoding also removes EXIF data (camera info and GPS location).
export async function processImage(file, { maxEdge = 1600, quality = 0.85 } = {}) {
  if (!file || !String(file.type).startsWith('image/')) {
    throw new Error('That file is not an image.');
  }
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return {
      blob: file,
      ext: file.type === 'image/gif' ? 'gif' : 'svg',
      width: 0,
      height: 0,
      size: file.size,
    };
  }
  const img = await decodeImage(file);
  try {
    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const png = file.type === 'image/png';
    if (!png) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img.src, 0, 0, w, h);
    const type = png ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process that image.'))), type, quality)
    );
    return { blob, ext: png ? 'png' : 'jpg', width: w, height: h, size: blob.size };
  } finally {
    img.done();
  }
}

// Accepts a full YouTube link or a bare 11-character ID. Returns '' if not recognised.
export function parseYouTubeId(input) {
  const s = String(input || '').trim();
  if (!s) return '';
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.replace(/^www\./, '');
    let id = '';
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      id = u.searchParams.get('v') || '';
      if (!id) {
        const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/);
        id = m ? m[1] : '';
      }
    }
    return /^[\w-]{11}$/.test(id) ? id : '';
  } catch (err) {
    return '';
  }
}

// Safe source-code strings for the snippets the composers generate.
export function jsString(s) {
  return `'${String(s)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r?\n/g, '\\n')}'`;
}

export function jsTemplate(s) {
  return `\`${String(s).replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')}\``;
}