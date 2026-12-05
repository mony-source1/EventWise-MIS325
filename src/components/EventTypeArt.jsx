// EventTypeArt: the picture for an event type, used on event cards, the event banner
// and the home page gallery. Also exports EventTypeChip (the small "type" label) and
// PhotoCredit (the photographer's name with a link to the photo page).
//
// TYPE_PHOTOS below is the ONE place that says which photo belongs to which type.
// The type comes from the event's saved eventType value (never from its name).
// Every photo is a local, optimized WebP copy in /public/images (nothing is loaded
// from another website), served at the right size by next/image. All five are from
// Pexels, used under the Pexels License (free to use; credit not required but given).
//
// If a photo ever fails to load, a neutral cream placeholder with the type's line
// icon is shown instead. On cards and banners the type is always written out in text
// next to the picture, so there the picture is decorative (alt=""); the home page
// gallery describes each photo.
'use client';

import { useState } from 'react';
import Image from 'next/image';
import Icon, { EVENT_TYPE_ICONS } from './Icon.jsx';
import { normalizeEventType, eventTypeLabel } from '@/lib/utils.js';

// position: which part of the photo stays in view ("x% y%") when it is cropped
//   wide = the short strip on event cards, arch = the tall arches (banner and gallery)
export const TYPE_PHOTOS = {
  Wedding: {
    src: '/images/hero-rings-calla-lilies.webp',
    width: 1200,
    height: 1800,
    alt: 'Two gold wedding rings tied with ivory ribbon on white lace, in front of white calla lilies',
    position: { wide: '50% 82%', arch: '50% 78%' },
    credit: { name: 'Cesar Casanova', href: 'https://www.pexels.com/photo/wedding-rings-near-white-flowers-4753767/' },
  },
  Graduation: {
    src: '/images/event-types/graduation-roses-cap.webp',
    width: 1200,
    height: 1800,
    alt: 'A bouquet of white roses and baby’s breath beside a black graduation cap and tassel',
    position: { wide: '50% 36%', arch: '58% 36%' },
    credit: { name: 'Thayná Barsan', href: 'https://www.pexels.com/photo/bouquet-and-bag-during-graduation-day-26885104/' },
  },
  Birthday: {
    src: '/images/event-types/birthday-cream-cake-candle.webp',
    width: 1200,
    height: 1799,
    alt: 'A cream frosted birthday cake with one lit gold candle beside a glass of champagne',
    position: { wide: '50% 53%', arch: '36% 64%' },
    credit: { name: 'Cup of Couple', href: 'https://www.pexels.com/photo/cake-with-a-candle-8015266/' },
  },
  Business: {
    src: '/images/event-types/business-beige-meeting-room.webp',
    width: 1200,
    height: 1200,
    alt: 'A bright meeting room with beige armchairs around a stone table by a tall window',
    position: { wide: '50% 64%', arch: '52% 62%' },
    credit: { name: 'Rodrigo Neto', href: 'https://www.pexels.com/photo/table-and-chairs-in-an-office-22696774/' },
  },
  Other: {
    src: '/images/event-types/other-table-setting.webp',
    width: 1200,
    height: 1804,
    alt: 'A round table set with white linen, champagne-colored napkins, silverware and wine glasses',
    position: { wide: '50% 46%', arch: '56% 46%' },
    credit: { name: 'Soulseeker', href: 'https://www.pexels.com/photo/elegantly-set-table-with-cutlery-plates-and-wineglasses-14703680/' },
  },
};

// variant: 'card' (wide strip), 'banner' (arch on the event page), 'gallery' (home page arch)
export default function EventTypeArt({ type, variant = 'card', sizes, describe = false, preload = false }) {
  const t = normalizeEventType(type);
  const photo = TYPE_PHOTOS[t];
  const shape = variant === 'card' ? 'wide' : 'arch';
  const [failed, setFailed] = useState(false); // photo could not load -> show the placeholder

  return (
    <div className={`type-art type-art-${variant} type-art-${t.toLowerCase()}`}>
      {photo && !failed ? (
        <Image
          src={photo.src}
          alt={describe ? photo.alt : ''}
          fill
          sizes={sizes}
          className="type-art-img"
          style={{ objectPosition: photo.position[shape] }}
          preload={preload}
          onError={() => setFailed(true)}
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

// Small "Photo: Name / Pexels" link for one event type's photo.
export function PhotoCredit({ type, className = '' }) {
  const credit = TYPE_PHOTOS[normalizeEventType(type)]?.credit;
  if (!credit) return null;
  return (
    <a className={`photo-credit-link ${className}`} href={credit.href} target="_blank" rel="noopener noreferrer">
      {credit.name}<span className="sr-only"> (photo on Pexels, opens in a new tab)</span>
    </a>
  );
}
