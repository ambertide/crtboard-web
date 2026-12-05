<script lang="ts">
    import type { HTMLBaseAttributes } from 'svelte/elements';

    export interface Props extends HTMLBaseAttributes {
        noPadding?: boolean
    }
    const {noPadding = false, children, ...rest }: Props = $props();
</script>

<section
    class={{
        "justify-end bg-gray-700 retro-card-shadow-xl-950 flex flex-col text-gray-50": true,
        "p-2": !noPadding,
        ...(rest.class && typeof rest.class === 'string' ? { [rest.class]: true } : {}),
    }}
>
    {@render children?.()}
</section>
