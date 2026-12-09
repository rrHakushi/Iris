import React from "react"

export interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string
  alt: string
  width?: number | string
  height?: number | string
  fill?: boolean
  unoptimized?: boolean
  priority?: boolean
}

export default function Image({ src, alt, width, height, fill, unoptimized: _u, priority: _p, style, ...rest }: ImageProps) {
  const mergedStyle = fill
    ? { position: "absolute" as const, inset: 0, width: "100%", height: "100%", objectFit: "cover" as const, ...style }
    : style
  return <img src={src} alt={alt} width={width} height={height} style={mergedStyle} {...rest} />
}
