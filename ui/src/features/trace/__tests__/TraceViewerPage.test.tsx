import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes, useLocation } from 'react-router'
import { vi } from 'vitest'
import { fetchAttachments } from '@/api/attachments'
import { renderWithProviders } from '@/test/render'
import type { AttachmentEntry } from '@/types/api'
import TraceViewerPage from '../TraceViewerPage'

vi.mock('@/api/attachments', () => ({
  fetchAttachments: vi.fn(),
  attachmentFileUrl: (_projectId: string, _reportId: string, source: string) => `/files/${source}`,
}))

const trace = (id: number, source: string): AttachmentEntry => ({
  id,
  name: `trace-${id}.zip`,
  source,
  mime_type: 'application/zip',
  size_bytes: 10,
  url: `/files/${source}`,
})

function CurrentLocation() {
  const { pathname, state } = useLocation()
  return <p data-testid="location">{`${pathname} ${JSON.stringify(state)}`}</p>
}

describe('TraceViewerPage', () => {
  it('keeps the opening page when stepping to the next trace', async () => {
    vi.mocked(fetchAttachments).mockResolvedValue({
      groups: [
        {
          test_name: 'logs in',
          test_status: 'failed',
          attachments: [trace(1, 'one.zip'), trace(2, 'two.zip')],
        },
      ],
      total: 2,
      limit: 100,
      offset: 0,
    })
    renderWithProviders(
      <Routes>
        <Route
          path="/projects/:id/trace/:source"
          element={
            <>
              <TraceViewerPage />
              <CurrentLocation />
            </>
          }
        />
      </Routes>,
      {
        route: {
          pathname: '/projects/12/trace/one.zip',
          search: '?reportId=5',
          state: { returnTo: '/projects/12/attachments' },
        },
      },
    )

    await screen.findByText('logs in')
    await userEvent.click(screen.getByRole('button', { name: 'Next trace' }))

    expect(screen.getByTestId('location')).toHaveTextContent(
      '/projects/12/trace/two.zip {"returnTo":"/projects/12/attachments"}',
    )
  })
})
