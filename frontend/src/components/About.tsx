'use client';

const techStack = [
    { name: 'Next.js', category: 'Framework' },
    { name: 'React', category: 'Library' },
    { name: 'TypeScript', category: 'Language' },
    { name: 'Tailwind CSS', category: 'Styling' },
    { name: 'Framer Motion', category: 'Animation' },
    { name: 'FastAPI', category: 'Backend' },
    { name: 'Nixtla', category: 'Forecasting' },
];

const About = () => {
    return (
        <section className="w-full bg-neutral-dark/50 px-4 py-24 md:px-8">
            <div className="mx-auto max-w-6xl">
                <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
                    <div className="md:col-span-5">
                        <h2 className="text-h2 font-bold leading-tight">About this Project</h2>
                        <p className="mt-4 text-body text-neutral-light">
                            This project is a portfolio piece designed to showcase a modern, design-driven approach to data applications. It combines a sophisticated forecasting backend with a meticulously crafted frontend that prioritizes clarity, hierarchy, and user experience.
                        </p>
                        <p className="mt-4 text-body text-neutral-light">
                            The aesthetic is inspired by the Swiss International Typographic Style, adapted for a contemporary digital context.
                        </p>
                    </div>
                    <div className="md:col-span-6 md:col-start-7">
                        <h3 className="text-h4 font-bold">Tech Stack & Tools</h3>
                        <div className="mt-6 flow-root">
                            <div className="-my-2 divide-y divide-neutral-dark">
                                {techStack.map((tech) => (
                                    <div key={tech.name} className="py-4 flex justify-between items-center">
                                        <p className="text-off-white font-medium">{tech.name}</p>
                                        <p className="text-neutral-light/70">{tech.category}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default About;
