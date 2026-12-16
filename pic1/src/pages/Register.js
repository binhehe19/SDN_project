import React from "react";

const Register = async () => {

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

export default Register;