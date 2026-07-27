import { auth, signIn, signOut } from "@/lib/auth";
import Link from "next/link";

export default async function Navbar() {
  const session = await auth();

  return (
    <nav className="flex items-center justify-between px-6 py-3 border-b bg-white z-50">
      <Link href="/" className="text-xl font-bold text-blue-600">
        PinSpot
      </Link>

      <div className="flex items-center gap-4">
        <Link
          href="/places/new"
          className="text-sm font-medium text-zinc-600 hover:text-zinc-900"
        >
          Add Place
        </Link>
        <Link
          href="/feed"
          className="text-sm font-medium text-zinc-600 hover:text-zinc-900"
        >
          Feed
        </Link>

        {session?.user ? (
          <div className="flex items-center gap-3">
            <Link
              href={`/users/${session.user.id}`}
              className="flex items-center gap-2"
            >
              {session.user.image && (
                <img
                  src={session.user.image}
                  alt=""
                  className="w-7 h-7 rounded-full"
                />
              )}
              <span className="text-sm text-zinc-700">
                {session.user.name}
              </span>
            </Link>
            <form
              action={async () => {
                "use server";
                await signOut();
              }}
            >
              <button
                type="submit"
                className="text-sm text-zinc-500 hover:text-zinc-700"
              >
                Sign out
              </button>
            </form>
          </div>
        ) : (
          <form
            action={async () => {
              "use server";
              await signIn("google");
            }}
          >
            <button
              type="submit"
              className="text-sm font-medium text-white bg-blue-600 px-4 py-1.5 rounded-full hover:bg-blue-700"
            >
              Sign in with Google
            </button>
          </form>
        )}
      </div>
    </nav>
  );
}
