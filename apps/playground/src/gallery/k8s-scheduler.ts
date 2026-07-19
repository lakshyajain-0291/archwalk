import type { ArchitectureSpec } from 'archwalk';

/** A Kubernetes-style control plane: desired state in a store, controllers and a scheduler that converge on it. */
export const k8sScheduler: ArchitectureSpec = {
  id: 'k8s-scheduler',
  title: 'A container scheduler',
  caption: 'Every component watches the store and works towards the desired state; nobody calls a worker directly.',
  groups: [{ id: 'control', label: 'Control plane' }, { id: 'nodes', label: 'Worker nodes' }],
  nodes: [
    { id: 'cli', label: 'CLI', kind: 'client', tier: 0, lane: 0, description: 'Submits a deployment.' },
    { id: 'api', label: 'API server', kind: 'service', tier: 1, lane: 0, group: 'control', description: 'Validates objects and is the only writer to the store.' },
    { id: 'store', label: 'State store', kind: 'store', tier: 1, lane: 1, group: 'control', description: 'Consistent key-value store of desired and actual state.' },
    { id: 'controller', label: 'Controllers', kind: 'worker', tier: 2, lane: 0, group: 'control', description: 'Turn deployments into pods and replace failed ones.' },
    { id: 'scheduler', label: 'Scheduler', kind: 'worker', tier: 2, lane: 1, group: 'control', description: 'Filters and scores nodes, then binds each pod.' },
    { id: 'agents', label: 'Node agents', kind: 'cluster', tier: 3, lane: 0, group: 'nodes', description: 'Start bound pods and report their status.' },
    { id: 'registry', label: 'Image registry', kind: 'external', tier: 3, lane: 1, description: 'Container images.' },
  ],
  edges: [
    { id: 'submit', from: 'cli', to: 'api', label: 'create deployment', protocol: 'HTTPS' },
    { id: 'persist', from: 'api', to: 'store', label: 'write' },
    { id: 'watch-c', from: 'controller', to: 'api', label: 'watch + create pods', sync: false },
    { id: 'watch-s', from: 'scheduler', to: 'api', label: 'watch unbound pods, bind', sync: false },
    { id: 'watch-a', from: 'agents', to: 'api', label: 'watch bound pods, report status', sync: false },
    { id: 'pull', from: 'agents', to: 'registry', label: 'pull image' },
  ],
  flows: [
    {
      id: 'schedule',
      title: 'Schedule a deployment',
      steps: [
        { id: 'submit', title: 'Submit', text: 'The CLI sends a deployment; the API server validates it and writes it to the store.', nodes: ['cli', 'api', 'store'], edges: ['submit', 'persist'] },
        { id: 'expand', title: 'Expand', text: 'The deployment controller sees it and creates three pods with no node.', nodes: ['controller', 'api'], edges: ['watch-c'] },
        { id: 'bind', title: 'Bind', text: 'The scheduler filters nodes that fit, scores the rest, and binds each pod.', nodes: ['scheduler', 'api'], edges: ['watch-s'] },
        { id: 'run', title: 'Run', text: 'Each agent sees its pods, pulls the image and starts them, then reports Running.', nodes: ['agents', 'registry', 'api'], edges: ['pull', 'watch-a'] },
      ],
    },
    {
      id: 'heal',
      title: 'A node dies',
      steps: [
        { id: 'silence', title: 'Silence', text: 'One agent stops reporting; after a grace period its pods are marked failed.', nodes: ['agents', 'api'], edges: ['watch-a'] },
        { id: 'replace', title: 'Replace', text: 'The controller creates replacements, and the scheduler places them elsewhere.', nodes: ['controller', 'scheduler', 'api'], edges: ['watch-c', 'watch-s'] },
      ],
    },
  ],
};
