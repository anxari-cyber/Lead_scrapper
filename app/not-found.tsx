import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-2 py-12 text-center">
      <h1 className="text-xl font-semibold">Lead not found</h1>
      <Link href="/" className="text-indigo-600 hover:underline">
        Back to board
      </Link>
    </div>
  );
}
