import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'

describe('AgentIcon', () => {
  it('never renders an image from a remote host', () => {
    const markup = renderToStaticMarkup(<AgentIcon agent="codebuddy" size={14} />)
    expect(markup).not.toMatch(/src="https?:/)
  })
})
