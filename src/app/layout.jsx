// Root layout: Next.js wraps EVERY page in this component.
// M1 (temporary): only the basic HTML shell. Step M2 adds the header, footer and styles.
export const metadata = {
  title: 'EventWise',
  description:
    'EventWise - plan small and medium-sized events: budget, guests, tasks and risks in one place.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
