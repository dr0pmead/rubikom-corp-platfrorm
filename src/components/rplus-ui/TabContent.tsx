import { cn } from "@/lib/utils";
import { ReactNode } from "react";
import { TabContentSkeleton } from "./FieldRowSkeleton";

interface TabContentProps {
    children?: ReactNode;
    /**
     * If true, content will be centered when empty.
     * If false, content will always be left-aligned.
     * Default: false
     */
    centerWhenEmpty?: boolean;
    /**
     * Whether the tab content is empty (used for conditional centering).
     * If not provided, centering logic is not applied.
     */
    isEmpty?: boolean;
    /**
     * Whether the content is loading.
     * If true, shows skeleton loader instead of children.
     */
    loading?: boolean;
    /**
     * Number of skeleton fields to show when loading.
     * Default: 5
     */
    skeletonFieldCount?: number;
    /**
     * Whether to show a separator in the skeleton.
     * Default: false
     */
    skeletonWithSeparator?: boolean;
    /**
     * Additional className to apply to the container.
     */
    className?: string;
}

/**
 * Standard tab content wrapper with consistent padding, max-width, and spacing.
 * Supports conditional centering for empty states and automatic skeleton loading.
 * 
 * @example
 * // Always left-aligned (default)
 * <TabContent>
 *   <FieldRow>...</FieldRow>
 * </TabContent>
 * 
 * @example
 * // Centered when empty, left-aligned when populated
 * <TabContent centerWhenEmpty isEmpty={fields.length === 0}>
 *   {fields.length > 0 ? renderFields() : <EmptyState />}
 * </TabContent>
 * 
 * @example
 * // With loading state
 * <TabContent loading={isLoading} skeletonFieldCount={7} skeletonWithSeparator>
 *   <FieldRow>...</FieldRow>
 * </TabContent>
 * 
 * @example
 * // Always centered (e.g., for "Coming Soon" states)
 * <TabContent className="mx-auto">
 *   <EmptyState title="Coming Soon" />
 * </TabContent>
 */
export function TabContent({
    children,
    centerWhenEmpty = false,
    isEmpty,
    loading = false,
    skeletonFieldCount = 5,
    skeletonWithSeparator = false,
    className
}: TabContentProps) {
    return (
        <div
            className={cn(
                "p-6 max-w-4xl w-full space-y-6",
                centerWhenEmpty && isEmpty && "mx-auto",
                className
            )}
        >
            {loading ? (
                <TabContentSkeleton
                    fieldCount={skeletonFieldCount}
                    withSeparator={skeletonWithSeparator}
                />
            ) : (
                children
            )}
        </div>
    );
}
