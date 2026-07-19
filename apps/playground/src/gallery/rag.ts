import type { ArchitectureSpec } from 'archwalk';

/** Retrieval-augmented generation: index documents offline, retrieve and ground answers online. */
export const rag: ArchitectureSpec = {
  id: 'rag',
  title: 'Question answering over your documents',
  caption: 'Answers cite retrieved passages; the model never sees the whole corpus.',
  groups: [{ id: 'ingest', label: 'Indexing (offline)' }],
  nodes: [
    { id: 'user', label: 'Chat UI', kind: 'client', tier: 0, lane: 0, description: 'Asks a question, shows the answer with citations.' },
    { id: 'api', label: 'Answer API', kind: 'service', tier: 1, lane: 0, description: 'Retrieves, builds the prompt, streams the answer.' },
    { id: 'embedder', label: 'Embedding model', kind: 'external', tier: 2, lane: 0, description: 'Turns text into vectors.' },
    { id: 'vectors', label: 'Vector index', kind: 'store', tier: 2, lane: 1, description: 'Chunk vectors with document ids.' },
    { id: 'llm', label: 'Language model', kind: 'external', tier: 3, lane: 0, description: 'Writes the answer from the retrieved passages.' },
    { id: 'docs', label: 'Document store', kind: 'store', tier: 2, lane: 2, description: 'Original documents and chunk text.' },
    { id: 'indexer', label: 'Indexer', kind: 'worker', tier: 1, lane: 2, group: 'ingest', description: 'Splits new documents into chunks and embeds them.' },
  ],
  edges: [
    { id: 'ask', from: 'user', to: 'api', label: 'question', protocol: 'HTTPS' },
    { id: 'embed-q', from: 'api', to: 'embedder', label: 'embed the question' },
    { id: 'search', from: 'api', to: 'vectors', label: 'top-k search' },
    { id: 'fetch', from: 'api', to: 'docs', label: 'fetch chunk text' },
    { id: 'generate', from: 'api', to: 'llm', label: 'prompt with passages' },
    { id: 'read', from: 'indexer', to: 'docs', label: 'read new documents', sync: false },
    { id: 'embed-d', from: 'indexer', to: 'vectors', label: 'upsert chunk vectors', sync: false },
  ],
  flows: [
    {
      id: 'answer',
      title: 'Answer a question',
      steps: [
        { id: 'embed', title: 'Embed', text: 'The API turns the question into a vector.', nodes: ['user', 'api', 'embedder'], edges: ['ask', 'embed-q'] },
        { id: 'retrieve', title: 'Retrieve', text: 'It finds the nearest chunks and fetches their text.', nodes: ['api', 'vectors', 'docs'], edges: ['search', 'fetch'] },
        { id: 'ground', title: 'Ground', text: 'The model answers from those passages only, citing each one.', nodes: ['api', 'llm'], edges: ['generate'] },
      ],
    },
    {
      id: 'index',
      title: 'Index a new document',
      steps: [
        { id: 'chunk', title: 'Chunk', text: 'The indexer splits the document into overlapping chunks.', nodes: ['indexer', 'docs'], edges: ['read'] },
        { id: 'store', title: 'Store', text: 'Each chunk is embedded and upserted, so the next question can find it.', nodes: ['indexer', 'vectors'], edges: ['embed-d'] },
      ],
    },
  ],
};
