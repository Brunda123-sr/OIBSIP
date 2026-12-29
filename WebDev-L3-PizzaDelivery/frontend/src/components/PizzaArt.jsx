// Draws a pizza from its ingredient names
const BASES = {
    "Thin Crust": { crust: "#d9a35b", width: 5 },
    "Classic Hand Tossed": { crust: "#d4954a", width: 9 },
    "Whole Wheat": { crust: "#a36a35", width: 8 },
    "Pan Crust": { crust: "#c07f36", width: 12 },
    "Cheese Burst": { crust: "#e0a648", width: 12, filling: "#ffe08a" }
};

const SAUCES = {
    "Classic Tomato": "#cf3a22",
    "Spicy Arrabbiata": "#a81f12",
    "Smoky Barbecue": "#6e2c17",
    "Basil Pesto": "#5d8a35",
    "Creamy Garlic": "#f1e3bd"
};

const CHEESES = {
    Mozzarella: "#fff0bf",
    Cheddar: "#f8b53c",
    Paneer: "#fffaf0",
    "Vegan Cheese": "#f6dc8c"
};

const TOPPINGS = {
    Onion: <path d="M-7 3a7 7 0 0 1 14 0" fill="none" stroke="#a4478a" strokeWidth="2.6" strokeLinecap="round" />,
    Tomato: (
        <>
            <circle r="7" fill="#d9331f" />
            <path d="M0-4v8M-4 0h8" stroke="#f79a80" strokeWidth="2" strokeLinecap="round" />
        </>
    ),
    Capsicum: <path d="M-7-3c2 9 12 9 14 0" fill="none" stroke="#2f8f3e" strokeWidth="4" strokeLinecap="round" />,
    "Sweet Corn": (
        <g fill="#ffcf24" stroke="#d99a00" strokeWidth=".6">
            <circle cx="-3" r="2.6" />
            <circle cx="3" cy="-2" r="2.6" />
            <circle cx="2" cy="4" r="2.6" />
        </g>
    ),
    Jalapeno: (
        <>
            <circle r="5.5" fill="#4f9a2c" />
            <circle r="3" fill="#d5e8a4" />
        </>
    ),
    Mushroom: <path d="M-7 0a7 6 0 0 1 14 0c0 2-4 1-4 1v5h-6V1s-4 1-4-1z" fill="#cbb299" stroke="#8d705a" strokeWidth="1" />,
    "Black Olives": <circle r="4" fill="none" stroke="#2b2430" strokeWidth="3.4" />,
    "Baby Spinach": <path d="M0-8c7 4 6 12 0 15c-6-3-7-11 0-15z" fill="#2c6e35" stroke="#1d4d25" strokeWidth=".8" />
};

const GOLDEN_ANGLE = 137.5;

// Spreads points evenly over the pizza, always in the same places
const pointAt = (index, total) => {
    const radius = 62 * Math.sqrt((index + 0.6) / total);
    const angle = (index * GOLDEN_ANGLE * Math.PI) / 180;

    return { x: 100 + radius * Math.cos(angle), y: 100 + radius * Math.sin(angle) };
};

function PizzaArt({ base, sauce, cheese, vegetables = [] }) {
    const crust = BASES[base] || { crust: "#e6cfa8", width: 8 };
    const inner = 92 - crust.width;
    const perTopping = Math.max(4, Math.ceil(14 / Math.max(1, vegetables.length)));
    const total = perTopping * vegetables.length;

    return (
        <svg className="pizza-art" viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="92" fill={crust.crust} />
            {crust.filling && (
                <circle cx="100" cy="100" r="86" fill="none" stroke={crust.filling} strokeWidth="4" strokeDasharray="14 7" strokeLinecap="round" />
            )}
            <circle cx="100" cy="100" r={inner} fill={SAUCES[sauce] || "#f3e3c6"} />

            {cheese && (
                <g fill={CHEESES[cheese] || "#ffeeb0"}>
                    {cheese === "Paneer" ? (
                        Array.from({ length: 16 }, (_, i) => {
                            const { x, y } = pointAt(i, 16);
                            return (
                                <rect key={i} x="-6" y="-6" width="12" height="12" rx="2" transform={`translate(${x} ${y}) rotate(${i * 41})`} />
                            );
                        })
                    ) : (
                        <>
                            <circle cx="100" cy="100" r={inner - 9} opacity=".78" />
                            {Array.from({ length: 11 }, (_, i) => {
                                const { x, y } = pointAt(i, 11);
                                return <circle key={i} cx={x} cy={y} r={9 + (i % 3) * 3} />;
                            })}
                        </>
                    )}
                </g>
            )}

            {Array.from({ length: total }, (_, i) => {
                const { x, y } = pointAt(i, total);
                return (
                    <g key={i} transform={`translate(${x} ${y}) rotate(${i * 67})`}>
                        {TOPPINGS[vegetables[i % vegetables.length]]}
                    </g>
                );
            })}
        </svg>
    );
}

export default PizzaArt;
