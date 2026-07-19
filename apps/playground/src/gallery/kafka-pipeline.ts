import type { ArchitectureSpec } from 'archwalk';

/** An event pipeline: producers write to Kafka, stream jobs enrich and aggregate, sinks serve reads. */
export const kafkaPipeline: ArchitectureSpec = {
  id: 'kafka-pipeline',
  title: 'Clickstream pipeline on Kafka',
  caption: 'Producers never wait for consumers: Kafka holds the events, and each stage reads at its own pace.',
  groups: [
    { id: 'kafka', label: 'Kafka cluster' },
    { id: 'serving', label: 'Serving' },
  ],
  nodes: [
    { id: 'web', label: 'Web app', kind: 'client', tier: 0, lane: 0, description: 'Emits page views and clicks.' },
    { id: 'mobile', label: 'Mobile app', kind: 'client', tier: 0, lane: 1, description: 'Batches events while offline.' },
    { id: 'collector', label: 'Collector', kind: 'service', tier: 1, lane: 0, description: 'Validates events and produces them to Kafka.' },
    { id: 'raw', label: 'raw-events', kind: 'queue', tier: 2, lane: 0, group: 'kafka', description: 'Topic, 12 partitions keyed by user id.' },
    { id: 'enriched', label: 'enriched-events', kind: 'queue', tier: 2, lane: 1, group: 'kafka', description: 'Topic with geo and session fields added.' },
    { id: 'enricher', label: 'Enricher', kind: 'worker', tier: 3, lane: 0, description: 'Stream job: joins geo data, sessionises.' },
    { id: 'aggregator', label: 'Aggregator', kind: 'worker', tier: 3, lane: 1, description: 'Windowed counts per page per minute.' },
    { id: 'olap', label: 'OLAP store', kind: 'store', tier: 4, lane: 0, group: 'serving', description: 'Column store for ad-hoc queries.' },
    { id: 'dash', label: 'Dashboards', kind: 'service', tier: 4, lane: 1, group: 'serving', description: 'Reads the minute counts.' },
    { id: 'lake', label: 'Object storage', kind: 'external', tier: 4, lane: 2, description: 'Hourly Parquet archive.', status: 'planned' },
  ],
  edges: [
    { id: 'e1', from: 'web', to: 'collector', label: 'POST /events', protocol: 'HTTPS' },
    { id: 'e2', from: 'mobile', to: 'collector', label: 'batched events', protocol: 'HTTPS' },
    { id: 'e3', from: 'collector', to: 'raw', label: 'produce', sync: false },
    { id: 'e4', from: 'raw', to: 'enricher', label: 'consume', sync: false },
    { id: 'e5', from: 'enricher', to: 'enriched', label: 'produce', sync: false },
    { id: 'e6', from: 'enriched', to: 'aggregator', label: 'consume', sync: false },
    { id: 'e7', from: 'enricher', to: 'olap', label: 'sink connector', sync: false },
    { id: 'e8', from: 'aggregator', to: 'dash', label: 'upsert counts' },
    { id: 'e9', from: 'enriched', to: 'lake', label: 'hourly export', sync: false },
  ],
  flows: [
    {
      id: 'event',
      title: 'Follow one click',
      steps: [
        { id: 'emit', title: 'Emit', text: 'The web app posts a click to the collector, which checks the schema.', nodes: ['web', 'collector'], edges: ['e1'] },
        { id: 'append', title: 'Append', text: 'The collector produces it to raw-events, keyed by user id, and returns at once.', nodes: ['collector', 'raw'], edges: ['e3'] },
        { id: 'enrich', title: 'Enrich', text: 'The enricher adds geo and session fields and writes enriched-events.', nodes: ['raw', 'enricher', 'enriched'], edges: ['e4', 'e5'] },
        { id: 'count', title: 'Count', text: 'The aggregator folds the click into its one-minute window and upserts the count.', nodes: ['enriched', 'aggregator', 'dash'], edges: ['e6', 'e8'] },
      ],
    },
    {
      id: 'replay',
      title: 'Replay after a bug',
      steps: [
        { id: 'reset', title: 'Reset offsets', text: 'Kafka keeps seven days of raw events, so the enricher rewinds its consumer group.', nodes: ['raw', 'enricher'], edges: ['e4'] },
        { id: 'rewrite', title: 'Rewrite', text: 'Fixed records flow to the OLAP store again; the sink overwrites by event id.', nodes: ['enricher', 'olap'], edges: ['e7'] },
      ],
    },
  ],
};
