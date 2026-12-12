import { useEffect } from 'react';

const useRestrictCopyPaste = (restrict = true) => {
    useEffect(() => {
        if (!restrict) return;

        const preventDefaultWrapper = (e) => {
            e.preventDefault();
            // Optionally could show a toast warning here
        };

        // Prevent copy, cut, paste
        document.addEventListener('copy', preventDefaultWrapper);
        document.addEventListener('cut', preventDefaultWrapper);
        document.addEventListener('paste', preventDefaultWrapper);

        // Prevent context menu (right click)
        document.addEventListener('contextmenu', preventDefaultWrapper);

        return () => {
            document.removeEventListener('copy', preventDefaultWrapper);
            document.removeEventListener('cut', preventDefaultWrapper);
            document.removeEventListener('paste', preventDefaultWrapper);
            document.removeEventListener('contextmenu', preventDefaultWrapper);
        };
    }, [restrict]);
};

export default useRestrictCopyPaste;
