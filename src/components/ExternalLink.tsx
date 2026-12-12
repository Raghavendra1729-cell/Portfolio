import type { ComponentPropsWithoutRef } from 'react'

// A link that opens in a new tab. noreferrer keeps the new page from reaching back into this one.
export function ExternalLink(props: ComponentPropsWithoutRef<'a'>) {
  return <a {...props} target="_blank" rel="noreferrer" />
}
