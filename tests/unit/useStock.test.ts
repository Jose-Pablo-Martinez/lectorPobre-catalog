/**
 * @file useStock.test.ts
 * @description Pruebas unitarias de `useStock.ts` para productos simples y
 * productos con variantes en vivo (`stockPorVariante`, `getStockForVariant` y cambio de ID).
 * @satisfies UT-VAR-04, RF-03, RF-14
 */

import { defineComponent } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { useStock } from '~/composables/useStock';
import type { ProductoVariante } from '~/types/sanity';

const VARIANTES_INICIALES: ProductoVariante[] = [
    {
        _key: 'chico-normal',
        sku: 'STK-CN',
        nombre: 'Chico · Normal',
        precio: 10,
        stock: 3,
        activo: true,
    },
    {
        _key: 'grande-holo',
        sku: 'STK-GH',
        nombre: 'Grande · Holográfico',
        precio: 25,
        stock: 2,
        activo: true,
    },
    {
        _key: 'oculta',
        sku: 'STK-OFF',
        nombre: 'Oculta',
        precio: 30,
        stock: 50,
        activo: false,
    },
];

describe('UT-VAR-04: useStock con soporte de variantes en vivo', () => {
    it('inicializa stock total y mapa por variante desde initialVariants excluyendo variantes inactivas', () => {
        const state = useStock('prod-var-1', {
            initialVariants: VARIANTES_INICIALES,
            autoFetch: false,
        });

        expect(state.stock.value).toBe(5);
        expect(state.stockPorVariante.value).toEqual({
            'chico-normal': 3,
            'grande-holo': 2,
            oculta: 50,
        });
        expect(state.getStockForVariant('chico-normal')).toBe(3);
        expect(state.getStockForVariant('grande-holo')).toBe(2);
        expect(state.getStockForVariant('no-existe')).toBe(0);
        expect(state.getStockForVariant()).toBe(5);
    });

    it('actualiza stockPorVariante y stock total tras consultar en vivo y soporta cambio de producto', async () => {
        const fetcher = vi
            .fn()
            .mockResolvedValueOnce({
                stock: 0,
                variantes: [
                    { _key: 'chico-normal', sku: 'STK-CN', stock: 0, activo: true },
                    { _key: 'grande-holo', sku: 'STK-GH', stock: 7, activo: true },
                ],
            })
            .mockResolvedValueOnce({
                stock: 12,
                variantes: null,
            });

        const state = useStock('prod-var-1', {
            initialVariants: VARIANTES_INICIALES,
            autoFetch: false,
            fetcher,
        });

        await state.consultarStock();
        expect(fetcher).toHaveBeenCalledWith('prod-var-1');
        expect(state.stock.value).toBe(7);
        expect(state.stockPorVariante.value).toEqual({
            'chico-normal': 0,
            'grande-holo': 7,
        });
        expect(state.getStockForVariant('chico-normal')).toBe(0);
        expect(state.getStockForVariant('grande-holo')).toBe(7);
        expect(state.disponible.value).toBe(true);

        // Re-consultar otro producto simple limpia stockPorVariante previo
        await state.consultarStock('prod-simple-2');
        expect(fetcher).toHaveBeenCalledWith('prod-simple-2');
        expect(state.stockPorVariante.value).toEqual({});
        expect(state.stock.value).toBe(12);
    });

    it('omite consulta cuando productoId está vacío y ejecuta autoFetch al montarse en componente', async () => {
        const emptyState = useStock('', { initialStock: 4, autoFetch: false });
        expect(await emptyState.consultarStock()).toBe(4);

        const autoFetcher = vi.fn().mockResolvedValue({ stock: 9 });
        let mountedStock: ReturnType<typeof useStock> | null = null;

        const DummyHost = defineComponent({
            setup() {
                mountedStock = useStock('prod-auto-1', {
                    initialStock: 1,
                    fetcher: autoFetcher,
                });
                return () => null;
            },
        });

        mount(DummyHost);
        await flushPromises();

        expect(autoFetcher).toHaveBeenCalledWith('prod-auto-1');
        expect(mountedStock!.stock.value).toBe(9);
        expect(mountedStock!.pocasUnidades.value).toBe(false);
    });

    it('evita condición de carrera cuando una consulta previa tarda más que una consulta más reciente', async () => {
        let resolveSlow!: (val: { stock: number }) => void;
        const slowPromise = new Promise<{ stock: number }>((resolve) => {
            resolveSlow = resolve;
        });

        const raceFetcher = vi
            .fn()
            .mockImplementationOnce(() => slowPromise)
            .mockResolvedValueOnce({
                stock: 0,
                variantes: [{ _key: 'v-b', sku: 'SKU-B', stock: 3, activo: true }],
            });

        const state = useStock('prod-A', { autoFetch: false, fetcher: raceFetcher });
        const firstCall = state.consultarStock('prod-A');
        const secondCall = state.consultarStock('prod-B');

        await secondCall;
        expect(state.stock.value).toBe(3);
        expect(state.getStockForVariant('v-b')).toBe(3);

        // Respuesta tardía de prod-A no debe sobrescribir los datos de prod-B
        resolveSlow({ stock: 99 });
        await firstCall;
        expect(state.stock.value).toBe(3);
        expect(state.getStockForVariant('v-b')).toBe(3);
    });

    it('ejecuta refresco silencioso en autoFetch cuando existe stock inicial SSG sin activar cargando', async () => {
        let resolveSilent!: (val: { stock: number }) => void;
        const silentFetcher = vi.fn().mockImplementation(
            () =>
                new Promise<{ stock: number }>((resolve) => {
                    resolveSilent = resolve;
                })
        );

        let mountedWithInitial: ReturnType<typeof useStock> | null = null;
        const HostWithInitial = defineComponent({
            setup() {
                mountedWithInitial = useStock('prod-ssg-1', {
                    initialStock: 4,
                    fetcher: silentFetcher,
                });
                return () => null;
            },
        });

        mount(HostWithInitial);
        expect(mountedWithInitial!.cargando.value).toBe(false);
        expect(mountedWithInitial!.stock.value).toBe(4);

        resolveSilent({ stock: 6 });
        await flushPromises();
        expect(mountedWithInitial!.cargando.value).toBe(false);
        expect(mountedWithInitial!.stock.value).toBe(6);

        // Cuando no existe dato inicial, sí activa cargando durante el fetch
        let resolveCold!: (val: { stock: number }) => void;
        const coldFetcher = vi.fn().mockImplementation(
            () =>
                new Promise<{ stock: number }>((resolve) => {
                    resolveCold = resolve;
                })
        );
        let mountedCold: ReturnType<typeof useStock> | null = null;
        const HostCold = defineComponent({
            setup() {
                mountedCold = useStock('prod-cold-1', {
                    fetcher: coldFetcher,
                });
                return () => null;
            },
        });

        mount(HostCold);
        expect(mountedCold!.cargando.value).toBe(true);
        resolveCold({ stock: 2 });
        await flushPromises();
        expect(mountedCold!.cargando.value).toBe(false);
        expect(mountedCold!.stock.value).toBe(2);
    });
});
