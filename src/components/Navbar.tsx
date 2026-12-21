import { useState } from 'react';
import { Menu, X, Zap } from 'lucide-react';

interface NavbarProps {
  onOpenBookings: () => void;
  bookingCount: number;
}

const NAV_LINKS = [
  { label: 'Home', href: '#top' },
  { label: 'Services', href: '#services' },
  { label: 'Pricing', href: '#pricing-preview' },
  { label: 'About', href: '#about-mentor' },
  { label: 'FAQ', href: '#faq' },
];

export function Navbar({ onOpenBookings, bookingCount }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = () => {
    setMobileMenuOpen(false);
  };

  const handleBookingsClick = () => {
    setMobileMenuOpen(false);
    onOpenBookings();
  };

  return (
    <header className="sticky top-0 z-40 bg-light-surface border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl h-20 flex items-center justify-between gap-gutter-lg">
        {/* Brand Mark */}
        <a
          href="#top"
          className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric rounded-sm shrink-0"
        >
          <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center">
            <Zap className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-title-md text-light-primary leading-tight whitespace-nowrap">
              Seat Sprint
            </span>
            <span className="font-label text-label-sm text-light-secondary tracking-wide whitespace-nowrap">
              NEET Mentorship
            </span>
          </div>
        </a>

        {/* Desktop Navigation */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-gutter-xl">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="nav-link-underline font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-gutter-md shrink-0">
          <button
            type="button"
            onClick={handleBookingsClick}
            className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-primary hover:text-light-secondary px-gutter-md py-gutter-sm rounded-md transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric"
          >
            <span>My Bookings</span>
            {bookingCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-light-secondary text-light-on-secondary text-[11px] font-mono tabular-nums">
                {bookingCount}
              </span>
            )}
          </button>
          <a
            href="#services"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg shadow-sm hover:bg-light-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric focus-visible:ring-offset-2 active:scale-[0.98] transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
          >
            Get Mentored
          </a>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric transition-colors duration-state-change ease-state-change cursor-pointer"
        >
          {mobileMenuOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Smooth Animated Mobile Navigation Drawer */}
      <div
        aria-hidden={!mobileMenuOpen}
        className={`lg:hidden grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
          mobileMenuOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-light-outline-variant bg-light-surface px-gutter-md py-gutter-lg">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-gutter-md">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={handleLinkClick}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors py-gutter-xs"
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={handleBookingsClick}
                tabIndex={mobileMenuOpen ? 0 : -1}
                className="flex items-center justify-between text-left font-label text-label-lg text-light-primary py-gutter-xs cursor-pointer"
              >
                <span>My Bookings</span>
                {bookingCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-light-secondary text-light-on-secondary text-[11px] font-mono tabular-nums">
                    {bookingCount}
                  </span>
                )}
              </button>
              <a
                href="#services"
                onClick={handleLinkClick}
                tabIndex={mobileMenuOpen ? 0 : -1}
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg active:scale-[0.98] transition-all duration-150"
              >
                Get Mentored
              </a>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
