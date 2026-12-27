/* 写真素材。ビルド時に AVIF / WebP と複数の大きさを作り、端末に合うものを読み込ませる。 */
import c1970 from './assets/cover-1970.jpg?w=320;640;1024&format=avif;webp;jpg&as=picture'
import c1980 from './assets/cover-1980.jpg?w=320;640;1024&format=avif;webp;jpg&as=picture'
import c1990 from './assets/cover-1990.jpg?w=320;640;1024&format=avif;webp;jpg&as=picture'
import c2000 from './assets/cover-2000.jpg?w=320;640;1024&format=avif;webp;jpg&as=picture'
import c2020 from './assets/cover-2020.jpg?w=320;640;1024&format=avif;webp;jpg&as=picture'
import base from './assets/base.jpg?w=640;1024&format=avif;webp;jpg&as=picture'
import record from './assets/record.png?w=551&format=webp;png&as=picture'
import arm from './assets/arm.png?w=128&format=webp;png&as=picture'

export const PHOTO = { base, record, arm }
/* 2010年代の表紙は未着。届くまで2000年代の絵を拡大して代用する。1970年代より前は1970年代の絵を使う。 */
const COVERS: Record<number, { pic: PictureData; zoom?: string; standin?: boolean }> = {
  1970: { pic: c1970 }, 1980: { pic: c1980 }, 1990: { pic: c1990 }, 2000: { pic: c2000 },
  2010: { pic: c2000, zoom: 'scale(1.45) translate(-8%,-12%)', standin: true }, 2020: { pic: c2020 },
}
export const coverOf = (dec: number) => COVERS[Math.min(2020, Math.max(1970, dec))] ?? COVERS[1970]

export function Pic({ data, sizes, className, style, eager }: { data: PictureData; sizes: string; className?: string; style?: React.CSSProperties; eager?: boolean }) {
  return (
    <picture>
      {Object.entries(data.sources).map(([fmt, srcset]) => <source key={fmt} type={'image/' + fmt} srcSet={srcset} sizes={sizes} />)}
      <img src={data.img.src} width={data.img.w} height={data.img.h} alt="" className={className} style={style}
        loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />
    </picture>
  )
}
