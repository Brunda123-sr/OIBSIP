import { useEffect, useState } from "react";
import Notice from "../components/Notice";
import { API, getErrorMessage } from "../services/api";

function Profile() {
    const [user, setUser] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        API.get("/auth/profile")
            .then((response) => setUser(response.data.user))
            .catch((err) => setError(getErrorMessage(err)));
    }, []);

    return (
        <section>
            <h1>Your profile</h1>
            <Notice error={error} />
            {!user && !error && <p>Loading your profile...</p>}

            {user && (
                <div className="panel profile-details">
                    <p><strong>Name:</strong> {user.name}</p>
                    <p><strong>Email:</strong> {user.email}</p>
                    <p><strong>User ID:</strong> {user.id}</p>
                    <p><strong>Status:</strong> Email verified</p>
                </div>
            )}
        </section>
    );
}

export default Profile;
