import { useEffect, useRef, useState } from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router'
import { useRouteHeadingFocus } from '../useRouteHeadingFocus'

let finishLoading = () => {}
let navigateTo: ReturnType<typeof useNavigate> = () => Promise.resolve()

// A page whose heading is replaced, in another parent, once its data arrives. With
// `headingWhileLoading` off it shows no heading until then, as a lazy page does.
function SwapPage({ headingWhileLoading }: { headingWhileLoading: boolean }) {
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    finishLoading = () => setLoaded(true)
  }, [])
  return (
    <>
      <button type="button">other</button>
      {loaded ? (
        <section>
          <h1>Page loaded</h1>
        </section>
      ) : (
        <div>{headingWhileLoading ? <h1>Page loading</h1> : <p>loading</p>}</div>
      )}
    </>
  )
}

// A page that renders at once and focuses its own target in a passive effect on mount.
function OwnTargetPage() {
  const target = useRef<HTMLElement>(null)
  useEffect(() => {
    target.current?.focus()
  }, [])
  return (
    <>
      <h1>Page own</h1>
      <section ref={target} tabIndex={-1} aria-label="own target" />
    </>
  )
}

function Harness() {
  useRouteHeadingFocus()
  const navigate = useNavigate()
  useEffect(() => {
    navigateTo = navigate
  }, [navigate])
  return (
    <div id="main-content">
      <Link to="/b">plain</Link>
      <Link to="/b" state={{ keepFocus: true }}>
        keep
      </Link>
      <Link to="/swap">swap</Link>
      <Link to="/late">late</Link>
      <Link to="/own">own</Link>
      <Routes>
        <Route path="/a" element={<h1>Page A</h1>} />
        <Route path="/b" element={<h1>Page B</h1>} />
        <Route path="/swap" element={<SwapPage headingWhileLoading />} />
        <Route path="/late" element={<SwapPage headingWhileLoading={false} />} />
        <Route path="/own" element={<OwnTargetPage />} />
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

  it('moves focus to the new heading when the page replaces the one it focused', async () => {
    renderHarness()
    await userEvent.click(screen.getByRole('link', { name: 'swap' }))
    expect(screen.getByRole('heading', { name: 'Page loading' })).toHaveFocus()

    act(() => finishLoading())

    expect(await screen.findByRole('heading', { name: 'Page loaded' })).toHaveFocus()
  })

  it('still focuses a late heading after a navigation that changes only the state', async () => {
    renderHarness()
    await userEvent.click(screen.getByRole('link', { name: 'late' }))

    act(() => void navigateTo('/late', { state: { reason: 'refresh' } }))
    act(() => finishLoading())

    expect(await screen.findByRole('heading', { name: 'Page loaded' })).toHaveFocus()
  })

  it('leaves focus on a control the user chose before the heading was replaced', async () => {
    renderHarness()
    await userEvent.click(screen.getByRole('link', { name: 'swap' }))
    await userEvent.click(screen.getByRole('button', { name: 'other' }))

    act(() => finishLoading())

    expect(await screen.findByRole('heading', { name: 'Page loaded' })).not.toHaveFocus()
    expect(screen.getByRole('button', { name: 'other' })).toHaveFocus()
  })

  it('leaves focus on a control the user chose while the page had no heading yet', async () => {
    renderHarness()
    await userEvent.click(screen.getByRole('link', { name: 'late' }))
    await userEvent.click(screen.getByRole('button', { name: 'other' }))

    act(() => finishLoading())

    expect(await screen.findByRole('heading', { name: 'Page loaded' })).not.toHaveFocus()
    expect(screen.getByRole('button', { name: 'other' })).toHaveFocus()
  })

  it('leaves focus on the target a page focuses itself when it renders at once', async () => {
    renderHarness()
    await userEvent.click(screen.getByRole('link', { name: 'own' }))
    expect(screen.getByRole('region', { name: 'own target' })).toHaveFocus()
    expect(screen.getByRole('heading', { name: 'Page own' })).not.toHaveFocus()
  })
})
