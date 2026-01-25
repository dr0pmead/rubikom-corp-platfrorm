import { useAuthStore } from "@/lib/auth/store";

export const usePermission = () => {
    const permissions = useAuthStore((state) => state.permissions);
    const isRoot = permissions.includes("*");

    const check = (permission: string) => {
        if (isRoot) return true;
        return permissions.includes(permission);
    };

    return { check };
};
