import Img from './Img'

/**
 * TilePicture: the picture inside a solid-colour tile (the tile itself must be
 * `relative overflow-hidden`). `kind` says how the picture sits on the colour:
 *   object  a cut-out product or logo, shown whole
 *   screen  a website screenshot in a plain browser frame, whole, with the colour
 *           showing on every side
 *   photo   fills the tile
 */
export default function TilePicture({ src, alt = '', kind = 'object', sizes = '(min-width: 1024px) 33vw, 100vw', className = '', loading = 'lazy' }) {
  if (kind === 'photo') {
    return <Img src={src} alt={alt} sizes={sizes} loading={loading} className={`absolute inset-0 h-full w-full object-cover ${className}`} />
  }
  if (kind === 'screen') {
    return (
      <span className={`screen-fit absolute inset-x-[7%] inset-y-[9%] flex items-center justify-center ${className}`}>
      <span className="screen-fit-frame block overflow-hidden rounded-xl bg-white shadow-[0_10px_24px_-6px_rgba(0,0,0,0.4)]">
        <span className="flex h-4 items-center gap-1.5 bg-gray-100 px-3" aria-hidden="true">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D20A11]" />
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          <span className="h-1.5 w-1.5 rounded-full bg-gray-300" />
        </span>
        <Img src={src} alt={alt} sizes={sizes} loading={loading} className="block aspect-[1440/694] w-full object-cover object-left-top" />
      </span>
      </span>
    )
  }
  return <Img src={src} alt={alt} sizes={sizes} loading={loading} className={`absolute inset-0 h-full w-full object-contain p-[7%] drop-shadow-[0_10px_16px_rgba(0,0,0,0.35)] ${className}`} />
}
