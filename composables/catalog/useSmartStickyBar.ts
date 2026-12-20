/**
 * @file composables/catalog/useSmartStickyBar.ts
 * @description Composable managing smart scroll visibility for the desktop sticky quick-bar,
 * the mobile floating thumb-zone pill, and global keyboard shortcuts (`Ctrl+K`, `Cmd+K`, `/`).
 * SSR-safe with full listener cleanup on unmount.
 * @satisfies RF-04, RF-18, RNF-02, RNF-05
 */

import { computed, onBeforeUnmount, onMounted, readonly, ref, type Ref } from 'vue';

export const SCROLL_DELTA_THRESHOLD = 12;
export const DEFAULT_TOOLBAR_FALLBACK_TOP = 320;

export interface SmartStickyBarOptions {
    /** Reference to the main toolbar wrapper used to compute when the user scrolled past it. */
    anchorRef: Ref<HTMLElement | null>;
    /** Callback executed when a keyboard shortcut or floating trigger requests search focus. */
    onFocusSearch: () => void;
    /** CSS selector for the page sticky header used to align toolbar exit threshold. */
    headerSelector?: string;
    /** CSS selector for the page footer used to hide the bottom floating pill on overlap. */
    footerSelector?: string;
}

/**
 * Resolves the sticky header bottom offset so quick-access bars appear right as the main
 * search toolbar slides behind the fixed header rather than after it leaves the screen.
 */
export function resolveHeaderOffset(headerEl: Element | null): number {
    if (!headerEl || typeof headerEl.getBoundingClientRect !== 'function') {
        return 0;
    }
    const rect = headerEl.getBoundingClientRect();
    if (rect.height <= 0 || rect.bottom <= 0) {
        return 0;
    }
    return Math.max(0, rect.bottom);
}

/**
 * Resolves the effective visible viewport height accounting for mobile browser toolbars
 * via visualViewport when available.
 */
export function resolveViewportHeight(): number {
    if (typeof window === 'undefined') {
        return 0;
    }
    const layoutHeight = window.innerHeight || 0;
    const visualHeight = window.visualViewport?.height || 0;
    if (visualHeight > 0 && layoutHeight > 0) {
        return Math.min(layoutHeight, visualHeight);
    }
    return visualHeight || layoutHeight;
}

/**
 * Checks whether the footer element has entered the visible viewport so bottom floating
 * controls can automatically hide instead of covering social or legal links.
 */
export function isFooterInViewport(footerEl: Element | null, viewportHeight: number): boolean {
    if (!footerEl || viewportHeight <= 0 || typeof footerEl.getBoundingClientRect !== 'function') {
        return false;
    }
    const rect = footerEl.getBoundingClientRect();
    if (rect.height <= 0 && rect.top === 0) {
        return false;
    }
    return rect.top < viewportHeight;
}

/**
 * Checks whether the event target is an editable form control to avoid hijacking `/` typing.
 */
export function isEditableElement(target: EventTarget | null): boolean {
    if (!target || typeof (target as HTMLElement).tagName !== 'string') {
        return false;
    }
    const element = target as HTMLElement;
    const tag = element.tagName.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return true;
    }
    return Boolean(element.isContentEditable);
}

/**
 * Tracks vertical scroll position and direction relative to the catalog toolbar anchor,
 * exposing reactive flags for mobile floating controls and desktop quick-access bar.
 *
 * @satisfies RF-04, RF-18, RNF-02, RNF-05
 */
export function useSmartStickyBar(options: SmartStickyBarOptions) {
    const isPastToolbar = ref(false);
    const isScrollingUp = ref(false);
    const isFooterVisible = ref(false);
    let lastScrollY = 0;
    const headerSelector = options.headerSelector ?? 'header';
    const footerSelector = options.footerSelector ?? 'footer';

    const showFloatingPill = computed<boolean>(
        () => isPastToolbar.value && !isFooterVisible.value
    );
    const showDesktopStickyBar = computed<boolean>(() => isPastToolbar.value);

    const resolveAnchorThreshold = (currentScrollY: number): number => {
        const anchorEl = options.anchorRef.value;
        if (!anchorEl || typeof anchorEl.getBoundingClientRect !== 'function') {
            return DEFAULT_TOOLBAR_FALLBACK_TOP;
        }
        const rect = anchorEl.getBoundingClientRect();
        if (rect.height <= 0 && rect.bottom <= 0) {
            return DEFAULT_TOOLBAR_FALLBACK_TOP;
        }
        return Math.max(120, rect.bottom + currentScrollY);
    };

    const evaluateScroll = (): void => {
        if (typeof window === 'undefined') return;
        const currentY = Math.max(0, window.scrollY || 0);
        const threshold = resolveAnchorThreshold(currentY);
        const headerEl =
            typeof document !== 'undefined' ? document.querySelector(headerSelector) : null;
        const headerOffset = resolveHeaderOffset(headerEl);
        isPastToolbar.value = currentY > Math.max(0, threshold - headerOffset);

        const footerEl =
            typeof document !== 'undefined' ? document.querySelector(footerSelector) : null;
        isFooterVisible.value = isFooterInViewport(footerEl, resolveViewportHeight());

        const delta = currentY - lastScrollY;
        if (Math.abs(delta) >= SCROLL_DELTA_THRESHOLD) {
            isScrollingUp.value = delta < 0;
            lastScrollY = currentY;
        }

        if (!isPastToolbar.value) {
            isScrollingUp.value = false;
        }
    };

    const handleGlobalKeydown = (ev: KeyboardEvent): void => {
        const isCmdOrCtrlK =
            (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k';
        const isSlashShortcut =
            ev.key === '/' &&
            !ev.ctrlKey &&
            !ev.metaKey &&
            !ev.altKey &&
            !isEditableElement(ev.target);

        if (isCmdOrCtrlK || isSlashShortcut) {
            ev.preventDefault();
            options.onFocusSearch();
        }
    };

    onMounted(() => {
        if (typeof window === 'undefined') return;
        lastScrollY = Math.max(0, window.scrollY || 0);
        if (lastScrollY > 0) {
            evaluateScroll();
        }
        window.addEventListener('scroll', evaluateScroll, { passive: true });
        window.addEventListener('resize', evaluateScroll, { passive: true });
        window.visualViewport?.addEventListener('resize', evaluateScroll, { passive: true });
        window.visualViewport?.addEventListener('scroll', evaluateScroll, { passive: true });
        window.addEventListener('keydown', handleGlobalKeydown);
    });

    onBeforeUnmount(() => {
        if (typeof window === 'undefined') return;
        window.removeEventListener('scroll', evaluateScroll);
        window.removeEventListener('resize', evaluateScroll);
        window.visualViewport?.removeEventListener('resize', evaluateScroll);
        window.visualViewport?.removeEventListener('scroll', evaluateScroll);
        window.removeEventListener('keydown', handleGlobalKeydown);
    });

    return {
        isPastToolbar: readonly(isPastToolbar),
        isScrollingUp: readonly(isScrollingUp),
        isFooterVisible: readonly(isFooterVisible),
        showFloatingPill,
        showDesktopStickyBar,
        evaluateScroll,
        handleGlobalKeydown,
    };
}
