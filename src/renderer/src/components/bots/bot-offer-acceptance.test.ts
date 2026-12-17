import { describe, expect, it } from 'vitest'
import { isBotOfferDestinationThisComputer } from './bot-offer-acceptance'

describe('isBotOfferDestinationThisComputer', () => {
  it('accepts an offer that names this installation', () => {
    expect(isBotOfferDestinationThisComputer({ installationId: 'inst-a' }, 'inst-a')).toBe(true)
  })

  it('refuses an offer that names another installation', () => {
    expect(isBotOfferDestinationThisComputer({ installationId: 'inst-b' }, 'inst-a')).toBe(false)
  })

  it('refuses a named destination while this installation is unknown', () => {
    expect(isBotOfferDestinationThisComputer({ installationId: 'inst-a' }, undefined)).toBe(false)
  })
})
