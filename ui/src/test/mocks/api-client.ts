import { vi } from 'vitest'

/**
 * Shared mock for @/api/client. This module is the replacement module.
 *
 * Put this line at module scope in test files that import modules depending
 * on apiClient or extractErrorMessage (Vitest 5 rejects a vi.mock() that is
 * nested in a helper function):
 *
 *   vi.mock('@/api/client', () => import('@/test/mocks/api-client'))
 *
 * apiClient has jest-style spy functions covering all HTTP verbs used in the
 * codebase. extractErrorMessage mirrors the real implementation so error-path
 * tests remain meaningful without hitting the network.
 */
export const apiClient = {
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}

export const extractErrorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e))
