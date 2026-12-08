/**
 * @file setup.ts
 * @description Configuración global de Vitest para pruebas de componentes Vue/Nuxt.
 * Registra un stub ligero para `<NuxtLink>` que preserva `href`, atributos accesibles y eventos.
 */

import { config } from '@vue/test-utils';
import { defineComponent, h } from 'vue';

const NuxtLinkStub = defineComponent({
    name: 'NuxtLink',
    inheritAttrs: false,
    props: {
        to: {
            type: [String, Object],
            required: false,
            default: '',
        },
    },
    setup(props, { attrs, slots }) {
        return () =>
            h(
                'a',
                {
                    ...attrs,
                    href: typeof props.to === 'string' ? props.to : '',
                },
                slots.default?.()
            );
    },
});

config.global.stubs = {
    ...(config.global.stubs ?? {}),
    NuxtLink: NuxtLinkStub,
};
