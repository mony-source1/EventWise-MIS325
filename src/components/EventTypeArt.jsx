// EventTypeArt: the picture for an event type, used on event cards, the event banner
// and the home page gallery. Also exports EventTypeChip, the small "type" label.
//
// Only APPROVED photos are listed in TYPE_PHOTOS. Every photo is a local, optimized copy
// in /public/images (nothing is loaded from another website). A type without an approved
// photo yet shows a neutral cream placeholder with the type's line icon instead.
//
// The event type is always written out in text next to the picture, so the picture is
// decorative on cards and banners (alt="") and is described only in the home gallery.
import Image from 'next/image';
import Icon, { EVENT_TYPE_ICONS } from './Icon.jsx';
import { normalizeEventType, eventTypeLabel } from '@/lib/utils.js';

export const TYPE_PHOTOS = {
  Wedding: {
    src: '/images/hero-rings-calla-lilies.webp',
    width: 1200,
    height: 1800,
    alt: 'Two gold wedding rings tied with ivory ribbon on white lace, in front of white calla lilies',
    // keeps both rings in view when the photo is cropped
    position: { arch: '50% 78%', wide: '50% 82%' },
    credit: {
      text: 'Cesar Casanova on Pexels',
      href: 'https://www.pexels.com/photo/wedding-rings-near-white-flowers-4753767/',
    },
  },
  // Graduation, Birthday, Business and Other: placeholders until photos are approved.
};

// variant: 'card' (wide strip), 'banner' (arch on the event page), 'gallery' (home page arch)
export default function EventTypeArt({ type, variant = 'card', sizes, describe = false, preload = false }) {
  const t = normalizeEventType(type);
  const photo = TYPE_PHOTOS[t];
  const shape = variant === 'card' ? 'wide' : 'arch';

  return (
    <div className={`type-art type-art-${variant} type-art-${t.toLowerCase()}`}>
      {photo ? (
        <Image
          src={photo.src}
          alt={describe ? photo.alt : ''}
          fill
          sizes={sizes}
          className="type-art-img"
          style={{ objectPosition: photo.position[shape] }}
          preload={preload}
        />
      ) : (
        <span className="type-art-placeholder" aria-hidden="true">
          <Icon name={EVENT_TYPE_ICONS[t]} strokeWidth={1.2} />
        </span>
      )}
    </div>
  );
}

// "Wedding", "Business / Conference", ... with its icon: never shown by picture alone.
export function EventTypeChip({ type, className = '' }) {
  const t = normalizeEventType(type);
  return (
    <span className={`chip chip-type ${className}`}>
      <Icon name={EVENT_TYPE_ICONS[t]} /> {eventTypeLabel(t)}
    </span>
  );
}
