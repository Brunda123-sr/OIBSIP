function FormField({ label, hint, ...input }) {
    const hintId = hint && `${input.name}-hint`;

    return (
        <div className="form-group">
            <label htmlFor={input.name}>{label}</label>
            <input id={input.name} aria-describedby={hintId} required {...input} />
            {hint && <small id={hintId}>{hint}</small>}
        </div>
    );
}

export default FormField;
