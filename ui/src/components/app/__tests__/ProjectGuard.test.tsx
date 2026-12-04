import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes, useLocation } from 'react-router'
import { renderWithProviders } from '@/test/render'
import { ApiError, NetworkError } from '@/api/client'
import { getProject, getProjectIndex } from '@/api/projects'
import { ProjectGuard } from '../ProjectGuard'

vi.mock('@/api/projects', () => ({
  getProjectIndex: vi.fn().mockResolvedValue({
    data: [{ project_id: 7, slug: 'my-slug' }],
    metadata: { message: 'ok' },
  }),
  getProject: vi.fn(),
}))

function Location() {
  const { pathname, search, hash } = useLocation()
  return <div data-testid="location">{pathname + search + hash}</div>
}

function CurrentUrl() {
  const { pathname, search, hash } = useLocation()
  return <div data-testid="current-url">{pathname + search + hash}</div>
}

function LocationState() {
  const { state } = useLocation()
  return <div data-testid="location-state">{JSON.stringify(state)}</div>
}

function renderGuard(path: string) {
  return renderWithProviders(
    <>
      <Routes>
        <Route path="/projects/:id" element={<ProjectGuard />}>
          <Route index element={<div data-testid="outlet" />} />
          <Route path="attachments" element={<Location />} />
          <Route path="*" element={<div data-testid="outlet" />} />
        </Route>
      </Routes>
      <CurrentUrl />
    </>,
    { route: path },
  )
}

describe('ProjectGuard', () => {
  it('redirects a slug URL to the numeric project id, keeping the tab, query and hash', async () => {
    renderGuard('/projects/my-slug/attachments?status=failed#top')

    expect(await screen.findByTestId('location')).toHaveTextContent(
      '/projects/7/attachments?status=failed#top',
    )
  })

  // The redirect is no navigation by the user: the page heading must not take focus, as on a numeric URL.
  it('carries keepFocus on the redirect and keeps the state the location had', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/projects/:id" element={<ProjectGuard />}>
          <Route index element={<LocationState />} />
        </Route>
      </Routes>,
      { route: { pathname: '/projects/my-slug', state: { from: 'search' } } },
    )

    expect(await screen.findByTestId('location-state')).toHaveTextContent(
      JSON.stringify({ from: 'search', keepFocus: true }),
    )
  })

  it('leaves a numeric URL as it is', async () => {
    renderGuard('/projects/7/attachments')

    expect(await screen.findByTestId('location')).toHaveTextContent('/projects/7/attachments')
  })

  it('shows a recovery state for an unknown project and stays on the URL', async () => {
    vi.mocked(getProject).mockRejectedValue(new ApiError('Not Found', { status: 404, data: {} }))
    renderGuard('/projects/999/analytics')

    expect(await screen.findByRole('heading', { name: 'Project not found' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Could not load the project' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Go to Runs' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Go to Projects' })).toHaveAttribute(
      'href',
      '/projects',
    )
    expect(screen.getByTestId('current-url')).toHaveTextContent('/projects/999/analytics')
  })

  // A failed request says nothing about whether the project exists, so it must not claim
  // "not found"; Retry asks both the list and the single project again.
  it.each([
    { failure: 'a server error', error: new ApiError('Boom', { status: 500, data: {} }) },
    { failure: 'a network failure', error: new NetworkError('offline') },
  ])('shows Retry after $failure, and recovers', async ({ error }) => {
    vi.mocked(getProject).mockRejectedValue(error)
    vi.mocked(getProjectIndex)
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce({
        data: [{ project_id: 12, slug: 'webshop-web' }],
        metadata: { message: 'ok' },
      })
    renderGuard('/projects/12')

    expect(await screen.findByRole('heading', { name: 'Could not load the project' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Project not found' })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByTestId('outlet')).toBeVisible()
  })
})
