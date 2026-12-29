import { createContext, useContext, useEffect, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "cart";

 
export const MAX_QUANTITY = 10;
 
export const MAX_LINES = 10;

const readCart = () => {
    try {
        return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
};

const recipeKey = ({ name, base, sauce, cheese, vegetables }) =>
    [name, base, sauce, cheese, ...[...vegetables].sort()].join("|");

// Cart lines hold ingredient ids only. Prices come from the menu.
export function CartProvider({ children }) {
    const [lines, setLines] = useState(readCart);

    useEffect(() => {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    }, [lines]);

    const addPizza = (pizza) => {
        const key = recipeKey(pizza);

        setLines((current) =>
            current.some((line) => line.key === key)
                ? current.map((line) =>
                      line.key === key
                          ? { ...line, quantity: Math.min(MAX_QUANTITY, line.quantity + 1) }
                          : line
                  )
                : [...current, { ...pizza, key, quantity: 1 }]
        );
    };

    const setQuantity = (key, quantity) =>
        setLines((current) =>
            quantity < 1
                ? current.filter((line) => line.key !== key)
                : current.map((line) => (line.key === key ? { ...line, quantity } : line))
        );

    const value = {
        lines,
        count: lines.reduce((sum, line) => sum + line.quantity, 0),
        addPizza,
        setQuantity,
        clearCart: () => setLines([])
    };

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(CartContext);
