import { Link } from 'react-router-dom';
import { Logo } from '@/app/Logo';

export default function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-bg px-5 py-10">
      <article className="mx-auto max-w-2xl space-y-4">
        <Link to="/" aria-label="Inkleaf home"><Logo /></Link>
        <h1 className="text-4xl">Privacy</h1>
        <p>Inkleaf is a reading tracker: your books, the pages you read, your stats and shared reading challenges. Here is what happens to your information.</p>
        <h2 className="text-2xl">What we store</h2>
        <p>Your email address and a hashed password, so you can sign in. What you fill in (books, pages read, ratings, reviews, quotes and challenges) is stored on your device and in your account, so the people you invite see the same library.</p>
        <h2 className="text-2xl">Who can see it</h2>
        <p>Only the people in your reading group: you and anyone who joined with your private invite link (up to 4 people). The owner can remove people and make a new link at any time. We don't sell or share your data, show ads, or use trackers.</p>
        <h2 className="text-2xl">Deleting your data</h2>
        <p>You can delete any book or challenge in the app. To delete your account and everything in it, message the shop you bought from and we'll remove it.</p>
        <p className="text-sm text-muted">Hosting: Vercel (app), Supabase (sign-in and storage).</p>
        <p><Link to="/" className="font-medium text-primary underline underline-offset-4">Back to the app</Link></p>
      </article>
    </main>
  );
}
