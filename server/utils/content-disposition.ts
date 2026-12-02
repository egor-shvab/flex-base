/** RFC 6266 with RFC 5987's encoded name: any character survives, none can break the header. */
export function buildContentDisposition(name: string, isInline: boolean): string {
  const asciiName = name.replace(/[^\x20-\x7e]|["\\]/g, '_')
  const encodedName = encodeURIComponent(name).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  )

  return `${isInline ? 'inline' : 'attachment'}; filename="${asciiName}"; filename*=UTF-8''${encodedName}`
}
