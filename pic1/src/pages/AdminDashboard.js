import React from "react";

const AdminDashboard = async () => {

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

export default AdminDashboard;