import { returnState, safeReturnTo } from './returnTo'

const viewer = { roles: ['viewer'] } as const
const here = '/projects/12/reports/5'

describe('returnState', () => {
  it('keeps the pathname, query and hash of the opening location', () => {
    expect(
      returnState({ pathname: '/projects/12/defects', search: '?status=open', hash: '#top' }),
    ).toEqual({ returnTo: '/projects/12/defects?status=open#top' })
  })
})

describe('safeReturnTo', () => {
  it('returns the opening location with its query and hash', () => {
    expect(safeReturnTo({ returnTo: '/projects/12/defects?status=open#top' }, here, viewer)).toBe(
      '/projects/12/defects?status=open#top',
    )
  })

  it.each(['/', '/projects', '/runs/7/abc1234'])('accepts %s as an origin', (origin) => {
    expect(safeReturnTo({ returnTo: origin }, here, viewer)).toBe(origin)
  })

  it.each([
    'https://evil.example/x',
    '//evil.example/x',
    '/\\evil.example',
    'javascript:alert(1)',
    '/login',
    '/no/such/page',
    '/projects/12/reports/5',
    '/projects/12/reports/5?tab=2',
  ])('rejects %s', (value) => {
    expect(safeReturnTo({ returnTo: value }, here, viewer)).toBeNull()
  })

  it.each([null, undefined, 42, 'text', {}, { returnTo: 7 }])(
    'rejects malformed state %p',
    (state) => {
      expect(safeReturnTo(state, here, viewer)).toBeNull()
    },
  )

  it('rejects a page the role may not open', () => {
    expect(safeReturnTo({ returnTo: '/admin' }, here, viewer)).toBeNull()
    expect(safeReturnTo({ returnTo: '/admin' }, here, { roles: ['admin'] })).toBe('/admin')
  })
})
