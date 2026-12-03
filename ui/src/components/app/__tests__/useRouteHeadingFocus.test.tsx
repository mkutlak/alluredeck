import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router'
import { useRouteHeadingFocus } from '../useRouteHeadingFocus'

function Harness() {
  useRouteHeadingFocus()
  return (
    <div id="main-content">
      <Link to="/b">plain</Link>
      <Link to="/b" state={{ keepFocus: true }}>
        keep
      </Link>
      <Routes>
        <Route path="/a" element={<h1>Page A</h1>} />
        <Route path="/b" element={<h1>Page B</h1>} />
      </Routes>
    </div>
  )
}

function renderHarness() {
  return render(
    <MemoryRouter initialEntries={['/a']}>
      <Harness />
    </MemoryRouter>,
  )
}

describe('useRouteHeadingFocus', () => {
  it('moves focus to the page heading after a navigation', async () => {
    renderHarness()
    await userEvent.click(screen.getByRole('link', { name: 'plain' }))
    expect(screen.getByRole('heading', { name: 'Page B' })).toHaveFocus()
  })

  it('leaves focus alone on first load', () => {
    renderHarness()
    expect(screen.getByRole('heading', { name: 'Page A' })).not.toHaveFocus()
  })

  it('leaves focus alone when the navigation asks to keep it', async () => {
    renderHarness()
    await userEvent.click(screen.getByRole('link', { name: 'keep' }))
    expect(screen.getByRole('heading', { name: 'Page B' })).not.toHaveFocus()
    expect(screen.getByRole('link', { name: 'keep' })).toHaveFocus()
  })
})
