import { useState } from "react";
import Notice from "../../components/Notice";
import useLiveUpdates from "../../hooks/useLiveUpdates";
import { ADMIN_TOKEN, AdminAPI, getErrorMessage } from "../../services/api";

const CATEGORIES = [
    ["base", "Pizza bases"],
    ["sauce", "Sauces"],
    ["cheese", "Cheeses"],
    ["vegetable", "Vegetables"]
];

function InventoryRow({ item, onSaved, onError }) {
    // Holds the typed values until they are saved, null when nothing changed
    const [draft, setDraft] = useState(null);
    const [saving, setSaving] = useState(false);
    const values = draft || { stock: item.stock, threshold: item.threshold, expectedStock: item.stock };
    const isLow = item.stock < item.threshold;

    const edit = (name) => (event) => setDraft({ ...values, [name]: event.target.value });

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);

        try {
            const response = await AdminAPI.patch(`/admin/inventory/${item._id}`, {
                stock: Number(values.stock),
                threshold: Number(values.threshold),
                expectedStock: values.expectedStock
            });
            onSaved(response.data.item);
        } catch (err) {
            onError(getErrorMessage(err));
        } finally {
            setDraft(null);
            setSaving(false);
        }
    };

    const formId = `item-${item._id}`;

    return (
        <tr className={isLow ? "low" : ""}>
            <th scope="row">{item.name}</th>
            <td>
                {item.stock} {isLow && <span className="low-label">Low</span>}
            </td>
            <td>
                <input form={formId} type="number" min="0" max="100000" step="1" required aria-label={`New stock for ${item.name}`} value={values.stock} onChange={edit("stock")} />
            </td>
            <td>
                <input form={formId} type="number" min="0" max="100000" step="1" required aria-label={`Alert threshold for ${item.name}`} value={values.threshold} onChange={edit("threshold")} />
            </td>
            <td>
                <form id={formId} onSubmit={save}>
                    <button className="button button-small" aria-label={`Save ${item.name}`} disabled={!draft || saving}>Save</button>
                </form>
            </td>
        </tr>
    );
}

function AdminInventory() {
    const [items, setItems] = useState(null);
    const [notice, setNotice] = useState(null);
    const [checking, setChecking] = useState(false);

    const load = async () => {
        try {
            const response = await AdminAPI.get("/admin/inventory");
            setItems(response.data.items);
        } catch (err) {
            setNotice({ error: getErrorMessage(err) });
        }
    };

    useLiveUpdates(ADMIN_TOKEN, load, { "order:new": load, "inventory:updated": load });

    const handleSaved = (saved) => {
        setItems((current) => current.map((item) => (item._id === saved._id ? saved : item)));
        setNotice({ success: `${saved.name} saved` });
    };

    const handleError = (error) => {
        setNotice({ error });
        load();
    };

    const runCheck = async () => {
        setChecking(true);

        try {
            const response = await AdminAPI.post("/admin/inventory/check");
            setNotice({ success: response.data.message });
        } catch (err) {
            setNotice({ error: getErrorMessage(err) });
        } finally {
            setChecking(false);
        }
    };

    return (
        <section>
            <div className="section-title">
                <h1>Inventory</h1>
                <button className="button button-quiet" onClick={runCheck} disabled={checking}>
                    {checking ? "Checking..." : "Check low stock now"}
                </button>
            </div>
            <p>
                Paid orders reduce stock on their own. A scheduled check emails you once
                when an item falls below its alert threshold.
            </p>

            <Notice {...notice} />
            {!items && !notice && <p>Loading inventory...</p>}

            {items && (
                <div className="inventory-grid">
                    {CATEGORIES.map(([category, title]) => (
                        <div className="panel" key={category}>
                            <table>
                                <caption>{title}</caption>
                                <thead>
                                    <tr>
                                        <th scope="col">Item</th>
                                        <th scope="col">In stock</th>
                                        <th scope="col">Set stock</th>
                                        <th scope="col">Alert below</th>
                                        <th scope="col"><span className="visually-hidden">Save</span></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items
                                        .filter((item) => item.category === category)
                                        .map((item) => (
                                            <InventoryRow key={item._id} item={item} onSaved={handleSaved} onError={handleError} />
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default AdminInventory;
