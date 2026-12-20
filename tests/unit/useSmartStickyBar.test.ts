/**
 * @file useSmartStickyBar.test.ts
 * @description Unit tests for useSmartStickyBar composable (scroll threshold, direction deadzone,
 * global keyboard shortcuts Ctrl+K / Cmd+K / `/`, editable target guard, and listener cleanup).
 * @satisfies RF-04, RF-18, RNF-02, RNF-05
 */

import { defineComponent, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    isEditableElement,
    isFooterInViewport,
    resolveHeaderOffset,
    resolveViewportHeight,
    useSmartStickyBar,
} from '~/composables/catalog/useSmartStickyBar';

function setWindowScrollY(value: number): void {
    Object.defineProperty(window, 'scrollY', {
        value,
        writable: true,
        configurable: true,
    });
}

function setWindowInnerHeight(value: number): void {
    Object.defineProperty(window, 'innerHeight', {
        value,
        writable: true,
        configurable: true,
    });
}

describe('useSmartStickyBar composable', () => {
    beforeEach(() => {
        setWindowScrollY(0);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('detects editable elements accurately to avoid hijacking `/` typing', () => {
        const input = document.createElement('input');
        const textarea = document.createElement('textarea');
        const select = document.createElement('select');
        const div = document.createElement('div');
        const editableDiv = document.createElement('div');
        editableDiv.setAttribute('contenteditable', 'true');
        Object.defineProperty(editableDiv, 'isContentEditable', { value: true });

        expect(isEditableElement(null)).toBe(false);
        expect(isEditableElement(div)).toBe(false);
        expect(isEditableElement(input)).toBe(true);
        expect(isEditableElement(textarea)).toBe(true);
        expect(isEditableElement(select)).toBe(true);
        expect(isEditableElement(editableDiv)).toBe(true);
    });

    it('tracks scroll past anchor and upward scroll direction with deadzone', () => {
        const onFocusSearch = vi.fn();
        const anchorEl = document.createElement('div');
        anchorEl.getBoundingClientRect = () =>
            ({
                bottom: 240 - window.scrollY,
                height: 180,
                top: 60 - window.scrollY,
                left: 0,
                right: 320,
                width: 320,
                x: 0,
                y: 60 - window.scrollY,
                toJSON: () => ({}),
            }) as DOMRect;

        let api!: ReturnType<typeof useSmartStickyBar>;

        const Harness = defineComponent({
            setup() {
                const anchorRef = ref<HTMLElement | null>(anchorEl);
                api = useSmartStickyBar({ anchorRef, onFocusSearch });
                return () => null;
            },
        });

        const wrapper = mount(Harness);
        expect(api.isPastToolbar.value).toBe(false);
        expect(api.showFloatingPill.value).toBe(false);
        expect(api.showDesktopStickyBar.value).toBe(false);

        // Scroll down past threshold (240 + 0 = 240) activates both mobile pill and desktop quick-bar
        setWindowScrollY(500);
        window.dispatchEvent(new Event('scroll'));
        expect(api.isPastToolbar.value).toBe(true);
        expect(api.showFloatingPill.value).toBe(true);
        expect(api.isScrollingUp.value).toBe(false);
        expect(api.showDesktopStickyBar.value).toBe(true);

        // Tiny jitter within deadzone (< 12px) does not flip direction
        setWindowScrollY(494);
        window.dispatchEvent(new Event('scroll'));
        expect(api.isScrollingUp.value).toBe(false);

        // Clear upward scroll (> 12px) keeps desktop smart sticky bar visible
        setWindowScrollY(420);
        window.dispatchEvent(new Event('scroll'));
        expect(api.isScrollingUp.value).toBe(true);
        expect(api.showDesktopStickyBar.value).toBe(true);

        // Scroll back above threshold resets flags
        setWindowScrollY(100);
        window.dispatchEvent(new Event('scroll'));
        expect(api.isPastToolbar.value).toBe(false);
        expect(api.isScrollingUp.value).toBe(false);
        expect(api.showFloatingPill.value).toBe(false);
        expect(api.showDesktopStickyBar.value).toBe(false);

        wrapper.unmount();
    });

    it('uses fallback threshold when anchor is absent and handles Ctrl+K, Cmd+K, `/` and unmount cleanup', () => {
        const onFocusSearch = vi.fn();
        let api!: ReturnType<typeof useSmartStickyBar>;

        const Harness = defineComponent({
            setup() {
                const anchorRef = ref<HTMLElement | null>(null);
                api = useSmartStickyBar({ anchorRef, onFocusSearch });
                return () => null;
            },
        });

        const wrapper = mount(Harness);

        setWindowScrollY(400);
        window.dispatchEvent(new Event('scroll'));
        expect(api.isPastToolbar.value).toBe(true);

        // Ctrl+K triggers focus
        const ctrlK = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true });
        window.dispatchEvent(ctrlK);
        expect(ctrlK.defaultPrevented).toBe(true);
        expect(onFocusSearch).toHaveBeenCalledTimes(1);

        // Meta+K triggers focus
        const metaK = new KeyboardEvent('keydown', { key: 'K', metaKey: true, cancelable: true });
        window.dispatchEvent(metaK);
        expect(onFocusSearch).toHaveBeenCalledTimes(2);

        // `/` outside inputs triggers focus
        const slashOutside = new KeyboardEvent('keydown', { key: '/', cancelable: true });
        window.dispatchEvent(slashOutside);
        expect(onFocusSearch).toHaveBeenCalledTimes(3);

        // `/` inside an input is ignored
        const input = document.createElement('input');
        document.body.appendChild(input);
        const slashInside = new KeyboardEvent('keydown', { key: '/', cancelable: true });
        input.dispatchEvent(slashInside);
        // Dispatch through window with target patched via Object.defineProperty
        const targetedSlash = new KeyboardEvent('keydown', { key: '/', cancelable: true });
        Object.defineProperty(targetedSlash, 'target', { value: input });
        window.dispatchEvent(targetedSlash);
        expect(onFocusSearch).toHaveBeenCalledTimes(3);
        input.remove();

        // After unmount, listeners are removed
        wrapper.unmount();
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
        expect(onFocusSearch).toHaveBeenCalledTimes(3);
    });

    it('isFooterInViewport detects when the footer element enters the visible viewport', () => {
        expect(isFooterInViewport(null, 700)).toBe(false);

        const footer = document.createElement('footer');
        footer.getBoundingClientRect = () =>
            ({
                top: 0,
                height: 0,
                bottom: 0,
                left: 0,
                right: 0,
                width: 0,
                x: 0,
                y: 0,
                toJSON: () => ({}),
            }) as DOMRect;
        expect(isFooterInViewport(footer, 700)).toBe(false);

        footer.getBoundingClientRect = () =>
            ({
                top: 750,
                height: 240,
                bottom: 990,
                left: 0,
                right: 390,
                width: 390,
                x: 0,
                y: 750,
                toJSON: () => ({}),
            }) as DOMRect;
        expect(isFooterInViewport(footer, 0)).toBe(false);
        expect(isFooterInViewport(footer, 700)).toBe(false);

        footer.getBoundingClientRect = () =>
            ({
                top: 680,
                height: 240,
                bottom: 920,
                left: 0,
                right: 390,
                width: 390,
                x: 0,
                y: 680,
                toJSON: () => ({}),
            }) as DOMRect;
        expect(isFooterInViewport(footer, 700)).toBe(true);
    });

    it('hides floating pill automatically when footer enters viewport on scroll or resize', () => {
        const originalInnerHeight = window.innerHeight;
        setWindowInnerHeight(700);

        const anchorEl = document.createElement('div');
        anchorEl.getBoundingClientRect = () =>
            ({
                bottom: 240 - window.scrollY,
                height: 180,
                top: 60 - window.scrollY,
                left: 0,
                right: 320,
                width: 320,
                x: 0,
                y: 60 - window.scrollY,
                toJSON: () => ({}),
            }) as DOMRect;

        const footer = document.createElement('footer');
        footer.getBoundingClientRect = () =>
            ({
                top: 1400 - window.scrollY,
                height: 240,
                bottom: 1640 - window.scrollY,
                left: 0,
                right: 390,
                width: 390,
                x: 0,
                y: 1400 - window.scrollY,
                toJSON: () => ({}),
            }) as DOMRect;
        document.body.appendChild(footer);

        let api!: ReturnType<typeof useSmartStickyBar>;

        const Harness = defineComponent({
            setup() {
                const anchorRef = ref<HTMLElement | null>(anchorEl);
                api = useSmartStickyBar({ anchorRef, onFocusSearch: vi.fn() });
                return () => null;
            },
        });

        const wrapper = mount(Harness);

        try {
            // Past toolbar, footer still below viewport (1400 - 500 = 900 >= 700)
            setWindowScrollY(500);
            window.dispatchEvent(new Event('scroll'));
            expect(api.isPastToolbar.value).toBe(true);
            expect(api.isFooterVisible.value).toBe(false);
            expect(api.showFloatingPill.value).toBe(true);

            // Scroll further down until footer enters viewport (1400 - 800 = 600 < 700)
            setWindowScrollY(800);
            window.dispatchEvent(new Event('scroll'));
            expect(api.isFooterVisible.value).toBe(true);
            expect(api.showFloatingPill.value).toBe(false);
            expect(api.showDesktopStickyBar.value).toBe(true);

            // Scroll back up away from footer -> floating pill returns
            setWindowScrollY(500);
            window.dispatchEvent(new Event('scroll'));
            expect(api.isFooterVisible.value).toBe(false);
            expect(api.showFloatingPill.value).toBe(true);

            // Viewport resize brings footer into view (900 < 950) -> floating pill hides, desktop stays visible
            setWindowInnerHeight(950);
            window.dispatchEvent(new Event('resize'));
            expect(api.isFooterVisible.value).toBe(true);
            expect(api.showFloatingPill.value).toBe(false);
            expect(api.showDesktopStickyBar.value).toBe(true);
        } finally {
            wrapper.unmount();
            footer.remove();
            setWindowInnerHeight(originalInnerHeight);
        }
    });

    it('resolveHeaderOffset and resolveViewportHeight align quick-bar threshold behind sticky header and visualViewport', () => {
        expect(resolveHeaderOffset(null)).toBe(0);

        const header = document.createElement('header');
        header.getBoundingClientRect = () =>
            ({
                bottom: 0,
                height: 0,
                top: 0,
                left: 0,
                right: 0,
                width: 0,
                x: 0,
                y: 0,
                toJSON: () => ({}),
            }) as DOMRect;
        expect(resolveHeaderOffset(header)).toBe(0);

        header.getBoundingClientRect = () =>
            ({
                bottom: 140,
                height: 140,
                top: 0,
                left: 0,
                right: 1280,
                width: 1280,
                x: 0,
                y: 0,
                toJSON: () => ({}),
            }) as DOMRect;
        expect(resolveHeaderOffset(header)).toBe(140);

        const originalInnerHeight = window.innerHeight;
        const originalVisualViewport = window.visualViewport;
        setWindowInnerHeight(800);
        Object.defineProperty(window, 'visualViewport', {
            value: {
                height: 640,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
            },
            writable: true,
            configurable: true,
        });
        expect(resolveViewportHeight()).toBe(640);

        const anchorEl = document.createElement('div');
        anchorEl.getBoundingClientRect = () =>
            ({
                bottom: 240 - window.scrollY,
                height: 180,
                top: 60 - window.scrollY,
                left: 0,
                right: 320,
                width: 320,
                x: 0,
                y: 60 - window.scrollY,
                toJSON: () => ({}),
            }) as DOMRect;
        document.body.appendChild(header);

        const footer = document.createElement('footer');
        footer.getBoundingClientRect = () =>
            ({
                top: 1400 - window.scrollY,
                height: 240,
                bottom: 1640 - window.scrollY,
                left: 0,
                right: 1280,
                width: 1280,
                x: 0,
                y: 1400 - window.scrollY,
                toJSON: () => ({}),
            }) as DOMRect;
        document.body.appendChild(footer);

        let api!: ReturnType<typeof useSmartStickyBar>;

        const Harness = defineComponent({
            setup() {
                const anchorRef = ref<HTMLElement | null>(anchorEl);
                api = useSmartStickyBar({ anchorRef, onFocusSearch: vi.fn() });
                return () => null;
            },
        });

        const wrapper = mount(Harness);

        try {
            // Threshold (240) - headerOffset (140) = 100 -> activates as soon as toolbar slides behind header
            setWindowScrollY(90);
            window.dispatchEvent(new Event('scroll'));
            expect(api.isPastToolbar.value).toBe(false);
            expect(api.showDesktopStickyBar.value).toBe(false);

            setWindowScrollY(120);
            window.dispatchEvent(new Event('scroll'));
            expect(api.isPastToolbar.value).toBe(true);
            expect(api.showDesktopStickyBar.value).toBe(true);

            // At footer, mobile pill hides while desktop bar remains available
            setWindowScrollY(900);
            window.dispatchEvent(new Event('scroll'));
            expect(api.isFooterVisible.value).toBe(true);
            expect(api.showFloatingPill.value).toBe(false);
            expect(api.showDesktopStickyBar.value).toBe(true);
        } finally {
            wrapper.unmount();
            header.remove();
            footer.remove();
            setWindowInnerHeight(originalInnerHeight);
            Object.defineProperty(window, 'visualViewport', {
                value: originalVisualViewport,
                writable: true,
                configurable: true,
            });
        }
    });

    it('evita recalcular layout al montar en scrollY === 0 y evalúa de inmediato si scrollY > 0', () => {
        const anchorRectSpy = vi.fn(
            () =>
                ({
                    bottom: 240 - window.scrollY,
                    height: 180,
                    top: 60 - window.scrollY,
                    left: 0,
                    right: 320,
                    width: 320,
                    x: 0,
                    y: 60 - window.scrollY,
                    toJSON: () => ({}),
                }) as DOMRect
        );
        const anchorEl = document.createElement('div');
        anchorEl.getBoundingClientRect = anchorRectSpy;

        let api!: ReturnType<typeof useSmartStickyBar>;
        const Harness = defineComponent({
            setup() {
                const anchorRef = ref<HTMLElement | null>(anchorEl);
                api = useSmartStickyBar({ anchorRef, onFocusSearch: vi.fn() });
                return () => null;
            },
        });

        setWindowScrollY(0);
        const wrapperTop = mount(Harness);
        expect(anchorRectSpy).not.toHaveBeenCalled();
        expect(api.isPastToolbar.value).toBe(false);
        wrapperTop.unmount();

        setWindowScrollY(500);
        const wrapperScrolled = mount(Harness);
        expect(anchorRectSpy).toHaveBeenCalled();
        expect(api.isPastToolbar.value).toBe(true);
        wrapperScrolled.unmount();
    });
});
