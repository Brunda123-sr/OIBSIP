import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Notice from "../components/Notice";
import PizzaArt from "../components/PizzaArt";
import { useCart } from "../context/CartContext";
import useMenu from "../hooks/useMenu";
import { formatPrice } from "../services/format";

const STEPS = [
    { key: "base", list: "bases", label: "Base", title: "Choose a base" },
    { key: "sauce", list: "sauces", label: "Sauce", title: "Choose a sauce" },
    { key: "cheese", list: "cheeses", label: "Cheese", title: "Choose a cheese" },
    { key: "vegetables", list: "vegetables", label: "Vegetables", title: "Choose your vegetables", multiple: true }
];

function PizzaBuilder() {
    const navigate = useNavigate();
    const { menu, error } = useMenu();
    const { addPizza } = useCart();
    const [stepIndex, setStepIndex] = useState(0);
    const [choice, setChoice] = useState({ base: null, sauce: null, cheese: null, vegetables: [] });

    if (!menu) {
        return error ? <Notice error={error} /> : <p>Loading ingredients...</p>;
    }

    const step = STEPS[stepIndex];
    const isLast = stepIndex === STEPS.length - 1;
    const chosen = [choice.base, choice.sauce, choice.cheese, ...choice.vegetables].filter(Boolean);
    const total = chosen.reduce((sum, item) => sum + item.price, 0);

    const isChosen = (item) =>
        step.multiple
            ? choice.vegetables.some((vegetable) => vegetable.id === item.id)
            : choice[step.key]?.id === item.id;

    const choose = (item) =>
        setChoice((current) => {
            if (!step.multiple) {
                return { ...current, [step.key]: item };
            }

            const without = current.vegetables.filter((vegetable) => vegetable.id !== item.id);

            return {
                ...current,
                vegetables: without.length < current.vegetables.length ? without : [...without, item]
            };
        });

    // A step opens once every choice before it is made
    const canOpen = (index) =>
        STEPS.slice(0, index).every(({ key, multiple }) => multiple || choice[key]);

    const handleFinish = () => {
        addPizza({
            name: "Custom pizza",
            base: choice.base.id,
            sauce: choice.sauce.id,
            cheese: choice.cheese.id,
            vegetables: choice.vegetables.map((item) => item.id)
        });
        navigate("/summary");
    };

    return (
        <div className="builder">
            <section className="builder-preview" aria-label="Your pizza">
                <PizzaArt
                    base={choice.base?.name}
                    sauce={choice.sauce?.name}
                    cheese={choice.cheese?.name}
                    vegetables={choice.vegetables.map((item) => item.name)}
                />
                <p className="builder-total" aria-live="polite">{formatPrice(total)}</p>
                <p>{chosen.length ? chosen.map((item) => item.name).join(", ") : "Your choices appear here."}</p>
            </section>

            <section>
                <ol className="builder-steps">
                    {STEPS.map((item, index) => (
                        <li key={item.key}>
                            <button
                                aria-current={index === stepIndex ? "step" : undefined}
                                disabled={!canOpen(index)}
                                onClick={() => setStepIndex(index)}
                            >
                                {index + 1}. {item.label}
                            </button>
                        </li>
                    ))}
                </ol>

                <fieldset className="options">
                    <legend>{step.title}</legend>
                    {step.multiple && <p>Pick as many as you like, or none.</p>}

                    {menu.ingredients[step.list].map((item) => (
                        <label key={item.id} className="option">
                            <input
                                type={step.multiple ? "checkbox" : "radio"}
                                name={step.key}
                                checked={isChosen(item)}
                                disabled={!item.available}
                                onChange={() => choose(item)}
                            />
                            <span>{item.name}</span>
                            <span className="option-price">
                                {item.available ? formatPrice(item.price) : "Out of stock"}
                            </span>
                        </label>
                    ))}
                </fieldset>

                <div className="button-row">
                    {stepIndex > 0 && (
                        <button className="button button-quiet" onClick={() => setStepIndex(stepIndex - 1)}>
                            Back
                        </button>
                    )}
                    {isLast ? (
                        <button className="button" onClick={handleFinish}>Add to cart</button>
                    ) : (
                        <button className="button" disabled={!canOpen(stepIndex + 1)} onClick={() => setStepIndex(stepIndex + 1)}>
                            Next: {STEPS[stepIndex + 1].label}
                        </button>
                    )}
                </div>
            </section>
        </div>
    );
}

export default PizzaBuilder;
