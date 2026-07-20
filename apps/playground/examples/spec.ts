import type { ArchitectureSpec } from 'archwalk';

// A spec is plain data: nodes on a tier/lane grid, edges, and narrated flows.
export const spec: ArchitectureSpec = {
  id: 'shortener',
  title: 'URL shortener',
  caption: 'Reads hit the cache first.',
  groups: [],
  nodes: [
    { id: 'browser', label: 'Browser', kind: 'client', tier: 0, lane: 0, description: 'Follows a short link.' },
    { id: 'api', label: 'API', kind: 'service', tier: 1, lane: 0, description: 'Resolves short codes.' },
    { id: 'cache', label: 'Redis', kind: 'store', tier: 2, lane: 0, description: 'Hot codes.' },
    { id: 'db', label: 'Postgres', kind: 'store', tier: 2, lane: 1, description: 'Every code.' },
  ],
  edges: [
    { id: 'get', from: 'browser', to: 'api', label: 'GET /:code' },
    { id: 'hit', from: 'api', to: 'cache', label: 'lookup' },
    { id: 'miss', from: 'api', to: 'db', label: 'on a miss' },
  ],
  flows: [
    {
      id: 'redirect',
      title: 'Follow a link',
      steps: [
        { id: 'ask', title: 'Ask', text: 'The browser asks the API for the code.', nodes: ['browser', 'api'], edges: ['get'] },
        { id: 'cache', title: 'Cache', text: 'Most codes are answered from Redis.', nodes: ['api', 'cache'], edges: ['hit'] },
        { id: 'db', title: 'Fall back', text: 'A miss reads Postgres and fills the cache.', nodes: ['api', 'db'], edges: ['miss'] },
      ],
    },
  ],
};
