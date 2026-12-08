/**
 * @file VariantSelector.test.ts
 * @description Pruebas unitarias de `VariantSelector.vue` para grupos nativos `<fieldset>` +
 * `<input type="radio">`, roving tabindex, navegación por teclado (flechas, Home, End),
 * matriz 2D, fallback plano, opciones agotadas transparentes y anuncios `<output aria-live="polite">`.
 * @satisfies RF-02, RF-14, RNF-05
 */

import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import VariantSelector from '~/components/VariantSelector.vue';
import type { ProductoVariante } from '~/types/sanity';

const VARIANTES_2D: ProductoVariante[] = [
    {
        _key: 'chico-normal',
        sku: 'STK-CN',
        nombre: 'Chico · Normal',
        precio: 10,
        stock: 0,
        activo: true,
        atributos: [
            { nombre: 'Tamaño', valor: 'Chico' },
            { nombre: 'Acabado', valor: 'Normal' },
        ],
    },
    {
        _key: 'chico-holo',
        sku: 'STK-CH',
        nombre: 'Chico · Holográfico',
        precio: 15,
        stock: 5,
        activo: true,
        atributos: [
            { nombre: 'Tamaño', valor: 'Chico' },
            { nombre: 'Acabado', valor: 'Holográfico' },
        ],
    },
    {
        _key: 'grande-normal',
        sku: 'STK-GN',
        nombre: 'Grande · Normal',
        precio: 20,
        stock: 3,
        activo: true,
        atributos: [
            { nombre: 'Tamaño', valor: 'Grande' },
            { nombre: 'Acabado', valor: 'Normal' },
        ],
    },
    {
        _key: 'grande-holo',
        sku: 'STK-GH',
        nombre: 'Grande · Holográfico',
        precio: 25,
        stock: 2,
        activo: true,
        atributos: [
            { nombre: 'Tamaño', valor: 'Grande' },
            { nombre: 'Acabado', valor: 'Holográfico' },
        ],
    },
];

describe('VariantSelector.vue: radios nativos HTML5 y teclado', () => {
    it('renderiza fieldsets con inputs radio nativos, roving tabindex y <output aria-live="polite">', async () => {
        const wrapper = mount(VariantSelector, {
            props: {
                variantes: VARIANTES_2D,
                modelValue: 'chico-holo',
            },
            attachTo: document.body,
        });

        const fieldsets = wrapper.findAll('fieldset');
        expect(fieldsets).toHaveLength(2);

        for (const fieldset of fieldsets) {
            expect(fieldset.find('legend').exists()).toBe(true);
            expect(fieldset.findAll('input[type="radio"]').length).toBeGreaterThan(0);
        }

        // Dimensión Tamaño: Chico está marcado (tabindex=0) y Grande tiene tabindex=-1, con asociación explícita for/id
        const chicoLabel = wrapper.find('[data-testid="variant-option-0-0"]');
        const grandeLabel = wrapper.find('[data-testid="variant-option-0-1"]');
        const chicoInput = chicoLabel.find('input[type="radio"]');
        const grandeInput = grandeLabel.find('input[type="radio"]');

        expect(chicoLabel.attributes('for')).toBeTruthy();
        expect(chicoLabel.attributes('for')).toBe(chicoInput.attributes('id'));
        expect(grandeLabel.attributes('for')).toBeTruthy();
        expect(grandeLabel.attributes('for')).toBe(grandeInput.attributes('id'));

        expect((chicoInput.element as HTMLInputElement).checked).toBe(true);
        expect(chicoInput.attributes('tabindex')).toBe('0');
        expect((grandeInput.element as HTMLInputElement).checked).toBe(false);
        expect(grandeInput.attributes('tabindex')).toBe('-1');

        // Cambio directo vía evento change en radio nativo (sin @click en <label>)
        await grandeInput.setValue(true);
        expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['grande-holo']);
        await chicoInput.setValue(true);
        expect(wrapper.emitted('update:modelValue')?.[1]).toEqual(['chico-holo']);

        // Opción agotada (Acabado: Normal cuando Tamaño=Chico) sigue clickeable y marcada con badge Agotado sin tachar el badge
        const normalLabel = wrapper.find('[data-testid="variant-option-1-0"]');
        const normalInput = normalLabel.find('input[type="radio"]');
        expect(normalInput.attributes('aria-label')).toContain('Agotado');
        expect(normalLabel.classes()).not.toContain('opacity-60');
        expect(normalLabel.text()).toContain('Agotado');
        const textSpan = normalLabel.find('span.line-through');
        expect(textSpan.exists()).toBe(true);
        expect(textSpan.text()).toBe('Normal');

        // Región <output aria-live="polite"> anuncia la selección activa
        const live = wrapper.find('output[data-testid="variant-live-announcement"]');
        expect(live.exists()).toBe(true);
        expect(live.attributes('aria-live')).toBe('polite');
        expect(live.text()).toContain('Chico · Holográfico');
        expect(live.text()).toContain('$15.00 MXN');

        // Navegar con flecha derecha mueve selección a Grande · Holográfico y traslada el foco
        await chicoInput.trigger('keydown', { key: 'ArrowRight' });
        expect(wrapper.emitted('update:modelValue')?.[2]).toEqual(['grande-holo']);

        await wrapper.setProps({ modelValue: 'grande-holo' });
        expect(document.activeElement).toBe(grandeInput.element);

        // Home regresa al primer elemento
        await grandeInput.trigger('keydown', { key: 'Home' });
        expect(wrapper.emitted('update:modelValue')?.[3]).toEqual(['chico-holo']);

        wrapper.unmount();
    });

    it('renderiza fallback plano cuando las variantes no tienen atributos y soporta End/ArrowUp', async () => {
        const variantesPlanas: ProductoVariante[] = [
            { _key: 'argolla', sku: 'LL-1', nombre: 'Argolla Clásica', precio: 80, stock: 3, activo: true },
            { _key: 'estrella', sku: 'LL-2', nombre: 'Argolla Estrella', precio: 95, stock: 0, activo: true },
        ];

        const wrapper = mount(VariantSelector, {
            props: {
                variantes: variantesPlanas,
                modelValue: 'argolla',
                compact: true,
            },
            attachTo: document.body,
        });

        expect(wrapper.find('[data-testid="variant-dimension-flat"]').exists()).toBe(true);
        const opt0Label = wrapper.find('[data-testid="variant-flat-option-0"]');
        const opt1Label = wrapper.find('[data-testid="variant-flat-option-1"]');
        const opt0Input = opt0Label.find('input[type="radio"]');
        const opt1Input = opt1Label.find('input[type="radio"]');

        expect(opt0Label.attributes('for')).toBeTruthy();
        expect(opt0Label.attributes('for')).toBe(opt0Input.attributes('id'));
        expect(opt1Label.attributes('for')).toBeTruthy();
        expect(opt1Label.attributes('for')).toBe(opt1Input.attributes('id'));
        expect(opt0Label.classes()).toContain('min-h-[44px]');
        expect(opt1Label.text()).toContain('Agotado');
        expect(opt1Label.find('span.line-through').text()).toBe('Argolla Estrella');

        await opt1Input.setValue(true);
        expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['estrella']);

        await opt0Input.trigger('keydown', { key: 'End' });
        expect(wrapper.emitted('update:modelValue')?.[1]).toEqual(['estrella']);

        await wrapper.setProps({ modelValue: 'estrella' });
        expect(document.activeElement).toBe(opt1Input.element);

        await opt1Input.trigger('keydown', { key: 'ArrowUp' });
        expect(wrapper.emitted('update:modelValue')?.[2]).toEqual(['argolla']);

        wrapper.unmount();
    });
});
