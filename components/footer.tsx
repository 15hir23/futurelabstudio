import Link from 'next/link'

export function Footer() {
  return (
    <footer className="border-t border-gray-200 px-8 py-10 text-sm" style={{ backgroundColor: '#f5f5f5', color: '#52525b' }}>
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between gap-6">
        <div>
          <div className="font-medium" style={{ color: '#262626' }}>futurelab studios</div>
          <div className="mt-2" style={{ color: '#52525b' }}>Enabling Abundance</div>
        </div>
        <div className="flex gap-6">
          <Link href="#" className="transition-colors hover:opacity-80" style={{ color: '#52525b' }}>
            Privacy
          </Link>
          <Link href="#" className="transition-colors hover:opacity-80" style={{ color: '#52525b' }}>
            Terms
          </Link>
          <Link href="#" className="transition-colors hover:opacity-80" style={{ color: '#52525b' }}>
            Contact
          </Link>
        </div>
      </div>
    </footer>
  )
}
