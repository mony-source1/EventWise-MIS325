// HeroPhoto: the arched photograph on the home page banner.
//
// Photo: "Wedding Rings Near White Flowers" by Cesar Casanova (Sagimedia) on Pexels,
// https://www.pexels.com/photo/wedding-rings-near-white-flowers-4753767/
// Used under the Pexels License (free to use; attribution not required but given below).
// A resized, optimized copy is stored in /public/images, so the live site never loads it
// from Pexels. next/image serves smaller versions to small screens automatically.
//
// The floating heart and sparkles are decorative (hidden from screen readers) and
// stand still for people who ask their device for less motion.
import Image from 'next/image';

const PHOTO_PAGE = 'https://www.pexels.com/photo/wedding-rings-near-white-flowers-4753767/';

export default function HeroPhoto({ compact = false }) {
  return (
    <figure className={`hero-photo ${compact ? 'hero-photo-compact' : ''}`}>
      <div className="hero-photo-frame">
        <Image
          src="/images/hero-rings-calla-lilies.webp"
          alt="Two gold wedding rings tied with ivory ribbon on white lace, in front of white calla lilies"
          width={1200}
          height={1800}
          sizes={compact ? '200px' : '(max-width: 700px) 230px, 340px'}
          className="hero-photo-img"
          preload
        />
      </div>

      <figcaption className="photo-credit">
        Photo by{' '}
        <a href={PHOTO_PAGE} target="_blank" rel="noopener noreferrer">
          Cesar Casanova on Pexels
        </a>
      </figcaption>

      {/* a single heart and two small sparkles in champagne */}
      <span className="float float-heart float-1" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
      </span>
      <span className="float float-sparkle float-2" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 3l1.8 6.2L20 12l-6.2 1.8L12 21l-1.8-7.2L4 12l6.2-2.8z" /></svg>
      </span>
      <span className="float float-sparkle float-3" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 3l1.8 6.2L20 12l-6.2 1.8L12 21l-1.8-7.2L4 12l6.2-2.8z" /></svg>
      </span>
    </figure>
  );
}
