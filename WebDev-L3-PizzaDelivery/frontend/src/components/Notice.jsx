function Notice({ error, success }) {
    if (error) {
        return <p className="error-message" role="alert">{error}</p>;
    }

    return success ? <p className="success-message" role="status">{success}</p> : null;
}

export default Notice;
