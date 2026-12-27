// アイコンを表紙の写真から作る： node scripts/icons.mjs
import sharp from 'sharp'
const src = 'src/assets/cover-1980.jpg'
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]])
  await sharp(src).resize(size, size, { fit: 'cover' }).png().toFile('public/' + name)
