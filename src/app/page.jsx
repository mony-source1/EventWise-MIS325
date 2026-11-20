// "/" - My Events.
// Page files in src/app are short: they set the browser-tab title and show the matching view.
import HomePage from '@/views/HomePage.jsx';

// The " · EventWise" title ending from layout.jsx only applies to pages in subfolders,
// so the home page writes its full title itself.
export const metadata = { title: { absolute: 'My Events · EventWise' } };

export default function Page() {
  return <HomePage />;
}
