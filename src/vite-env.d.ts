/// <reference types="vite/client" />
interface PictureData {
  sources: Record<string, string>
  img: { src: string; w: number; h: number }
}
declare module '*&as=picture' {
  const data: PictureData
  export default data
}
