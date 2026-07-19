import type { ArchitectureSpec } from 'archwalk';

/** A CDN in front of an origin: edge caches, a shield tier, and purges. */
export const cdnEdge: ArchitectureSpec = {
  id: 'cdn-edge',
  title: 'Edge caching with an origin shield',
  caption: 'Most requests end at the edge; misses collapse at the shield, so the origin sees one request per object.',
  groups: [{ id: 'cdn', label: 'CDN' }],
  nodes: [
    { id: 'browser', label: 'Browser', kind: 'client', tier: 0, lane: 0, description: 'Requests a page and its assets.' },
    { id: 'dns', label: 'GeoDNS', kind: 'external', tier: 0, lane: 1, description: 'Sends the browser to the nearest edge.' },
    { id: 'edge', label: 'Edge PoPs', kind: 'cluster', tier: 1, lane: 0, group: 'cdn', description: 'Hundreds of caches close to users.' },
    { id: 'shield', label: 'Shield', kind: 'service', tier: 2, lane: 0, group: 'cdn', description: 'One regional cache in front of the origin.' },
    { id: 'origin', label: 'Origin', kind: 'service', tier: 3, lane: 0, description: 'Renders pages; sets Cache-Control.' },
    { id: 'bucket', label: 'Asset bucket', kind: 'store', tier: 3, lane: 1, description: 'Versioned static files.' },
    { id: 'deploy', label: 'Deploy job', kind: 'worker', tier: 2, lane: 1, description: 'Uploads assets, then purges changed paths.' },
  ],
  edges: [
    { id: 'resolve', from: 'browser', to: 'dns', label: 'resolve' },
    { id: 'get', from: 'browser', to: 'edge', label: 'GET', protocol: 'HTTP/2' },
    { id: 'miss', from: 'edge', to: 'shield', label: 'cache miss' },
    { id: 'fill', from: 'shield', to: 'origin', label: 'collapsed fill' },
    { id: 'assets', from: 'shield', to: 'bucket', label: 'asset fill' },
    { id: 'upload', from: 'deploy', to: 'bucket', label: 'upload', sync: false },
    { id: 'purge', from: 'deploy', to: 'edge', label: 'purge paths', sync: false },
  ],
  flows: [
    {
      id: 'request',
      title: 'A cold request',
      steps: [
        { id: 'route', title: 'Route', text: 'GeoDNS answers with the nearest edge address.', nodes: ['browser', 'dns'], edges: ['resolve'] },
        { id: 'edge', title: 'Edge miss', text: 'The edge has no copy and asks the shield instead of the origin.', nodes: ['browser', 'edge', 'shield'], edges: ['get', 'miss'] },
        { id: 'fill', title: 'Fill once', text: 'The shield collapses concurrent misses into one origin request and caches the reply.', nodes: ['shield', 'origin'], edges: ['fill'] },
      ],
    },
    {
      id: 'deploy',
      title: 'Ship a change',
      steps: [
        { id: 'upload', title: 'Upload', text: 'New assets get new hashed names, so old pages keep working.', nodes: ['deploy', 'bucket'], edges: ['upload'] },
        { id: 'purge', title: 'Purge', text: 'Only HTML paths are purged; the next request refills them.', nodes: ['deploy', 'edge'], edges: ['purge'] },
      ],
    },
  ],
};
