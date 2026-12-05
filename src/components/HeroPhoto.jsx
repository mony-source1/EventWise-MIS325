// HeroPhoto: the home page banner's gallery of five small arches, one per event type
// (Wedding, Graduation, Birthday, Business / Conference, Other), so the home page
// welcomes every kind of event instead of only weddings.
//
// Pictures come from EventTypeArt: approved local photos, or a neutral cream
// placeholder with the type's line icon until a photo is approved.
// Wedding photo: "Wedding Rings Near White Flowers" by Cesar Casanova on Pexels
// (Pexels License; attribution not required but given below).
//
// The two small sparkles are decorative (hidden from screen readers) and stand still
// for people who ask their device for less motion.
import EventTypeArt, { TYPE_PHOTOS } from './EventTypeArt.jsx';
import { EVENT_TYPES, eventTypeLabel } from '@/lib/utils.js';

export default function HeroPhoto({ compact = false }) {
  const credits = EVENT_TYPES.filter((t) => TYPE_PHOTOS[t]?.credit);

  return (
    <figure className={`hero-photo hero-gallery ${compact ? 'hero-photo-compact' : ''}`}>
      <ul className="gallery-arches" aria-label="Event types EventWise supports">
        {EVENT_TYPES.map((type) => (
          <li key={type} className="gallery-item">
            <EventTypeArt
              type={type}
              variant="gallery"
              describe
              sizes={compact ? '90px' : '(max-width: 700px) 100px, 130px'}
              preload={type === 'Wedding'}
            />
            <span className="gallery-label">{eventTypeLabel(type)}</span>
          </li>
        ))}
      </ul>

      {credits.length > 0 && (
        <figcaption className="photo-credit">
          {credits.map((type) => (
            <span key={type}>
              {eventTypeLabel(type)} photo by{' '}
              <a href={TYPE_PHOTOS[type].credit.href} target="_blank" rel="noopener noreferrer">
                {TYPE_PHOTOS[type].credit.text}
              </a>
            </span>
          ))}
        </figcaption>
      )}

      {/* two small champagne sparkles */}
      <span className="float float-sparkle float-2" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 3l1.8 6.2L20 12l-6.2 1.8L12 21l-1.8-7.2L4 12l6.2-2.8z" /></svg>
      </span>
      <span className="float float-sparkle float-3" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 3l1.8 6.2L20 12l-6.2 1.8L12 21l-1.8-7.2L4 12l6.2-2.8z" /></svg>
      </span>
    </figure>
  );
}
