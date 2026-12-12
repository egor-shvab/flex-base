export function toInitials(name: string): string {
  const letters = name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')

  return letters.toUpperCase() || '?'
}

/**
 * Two letters standing in for a table's name in the sidebar's rail: a one-word name gives its
 * first two, so "People" and "Projects" do not both read "P".
 */
export function toMonogram(name: string): string {
  const initials = toInitials(name)
  if (initials.length > 1) return initials

  const word = name.trim()
  return word.length > 1 ? `${word[0]}${word[1]}`.toUpperCase() : initials
}
