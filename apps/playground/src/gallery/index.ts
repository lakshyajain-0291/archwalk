import type { ArchitectureSpec } from 'archwalk';
import { cdnEdge } from './cdn-edge';
import { k8sScheduler } from './k8s-scheduler';
import { kafkaPipeline } from './kafka-pipeline';
import { paymentSaga } from './payment-saga';
import { rag } from './rag';
import { urlShortener } from './url-shortener';

/** Example systems, in the order the gallery shows them. All fictional and generic. */
export const GALLERY: ArchitectureSpec[] = [urlShortener, kafkaPipeline, k8sScheduler, rag, cdnEdge, paymentSaga];

export const findGallerySpec = (id: string) => GALLERY.find((s) => s.id === id);
