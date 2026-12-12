import { useState, useEffect } from 'react';

const usePageVisibility = () => {
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                setIsVisible(false);
            } else {
                setIsVisible(true);
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Set initial state
        setIsVisible(document.visibilityState === 'visible');

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, []);

    return isVisible;
};

export default usePageVisibility;
