// Recorta la foto al centro (cuadrada) y la reduce antes de subirla,
// así pesa ~30-60 KB y se puede guardar directo en MongoDB.
export async function resizeImage(file, max = 512, quality = 0.85) {
  if (!file?.type?.startsWith('image/')) throw new Error('Elige un archivo de imagen')
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('No se pudo leer la imagen. Prueba con una foto JPG o PNG.')
  }
  const side = Math.min(bitmap.width, bitmap.height)
  const out = Math.min(max, side)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = out
  canvas
    .getContext('2d')
    .drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, out, out)
  bitmap.close?.()
  return canvas.toDataURL('image/jpeg', quality)
}

// Lee un archivo de /public como data URL (para meter el logo en el PDF)
export async function urlToDataUrl(url) {
  const blob = await (await fetch(url)).blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export function imageSize(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = reject
    img.src = dataUrl
  })
}
