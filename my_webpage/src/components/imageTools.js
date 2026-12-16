export function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function extOf(name, fallback) {
  const m = /\.([A-Za-z0-9]{2,5})$/.exec(name || '');
  return m ? m[1].toLowerCase() : fallback;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          "This browser can't read that image. If it's a HEIC photo from an iPhone, export it as a JPG first."
        )
      );
    };
    img.src = url;
  });
}

// Shrinks a photo to at most maxEdge px on its long side and re-compresses
// it. Re-encoding also drops hidden metadata such as GPS location. GIFs and
// SVGs are kept as they are, since a canvas would flatten them.
export async function processImage(file, maxEdge = 1600, quality = 0.85) {
  if (!file.type.startsWith('image/')) {
    throw new Error("That doesn't look like an image file.");
  }
  if (/gif|svg/.test(file.type)) {
    return {
      blob: file,
      ext: extOf(file.name, file.type.includes('svg') ? 'svg' : 'gif'),
      originalBytes: file.size,
      newBytes: file.size,
      resized: false,
      width: 0,
      height: 0,
    };
  }

  const { img, url } = await loadImage(file);
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const scale = Math.min(1, maxEdge / Math.max(w, h));
    const cw = Math.round(w * scale);
    const ch = Math.round(h * scale);

    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');

    const isPng = file.type === 'image/png';
    if (!isPng) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
    }
    ctx.drawImage(img, 0, 0, cw, ch);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Could not process that image.'))),
        isPng ? 'image/png' : 'image/jpeg',
        quality
      );
    });

    return {
      blob,
      ext: isPng ? 'png' : 'jpg',
      originalBytes: file.size,
      newBytes: blob.size,
      resized: scale < 1,
      width: cw,
      height: ch,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}