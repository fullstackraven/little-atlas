import { Loader, Texture, TextureLoader } from 'three'

// Request a smaller decode of the two regional maps on touch devices.
// Keep one URL per asset, including in the offline cache.
export class AtlasLoader extends Loader<Texture> {
  limit = 8192
  load(...[url, ready, progress, error]: Parameters<Loader<Texture>['load']>) {
    const standard = () =>
      new TextureLoader(this.manager).load(url, ready, progress, error)
    if (
      this.limit >= 8192 ||
      !/\/(water\.webp|detail\.jpg)$/.test(url) ||
      !globalThis.createImageBitmap
    ) {
      return standard()
    }
    const width = this.limit
    const texture = new Texture()
    fetch(url)
      .then((response) => response.blob())
      .then((blob) =>
        createImageBitmap(blob, {
          resizeWidth: width,
          resizeHeight: width / 2,
          resizeQuality: 'high',
          colorSpaceConversion: 'none',
        }),
      )
      .then((bitmap) => {
        texture.image = bitmap
        texture.needsUpdate = true
        ready?.(texture)
      })
      .catch(standard)
    return texture
  }
}
