import React from "react";

const Profile = async () => {

    const [showFlash, setShowFlash] = useState(true);

    const { currentUser, loading } = useAuth();

    if (loading) {
        return <div>Loading...</div>;
    }

    return (
        <>
        </>
    );
};

export default Profile;