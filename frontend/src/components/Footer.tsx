'use client';

const Footer = () => {
    return (
        <footer className="w-full bg-ink-black px-4 py-16 md:px-8">
            <div className="mx-auto max-w-6xl border-t border-neutral-dark pt-8">
                <div className="flex flex-col items-start justify-between gap-y-4 md:flex-row md:items-center">
                    <div>
                        <p className="text-sm font-semibold text-off-white">Nixtla Forecast Studio</p>
                        <p className="text-sm text-neutral-light/70">© 2025. A demonstration project.</p>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
