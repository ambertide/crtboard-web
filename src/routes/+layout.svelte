<script lang="ts">
    import '@fontsource/vt323';
    import '@fontsource-variable/handjet';
    import './layout.css';
    import favicon from '#lib/assets/favicon.svg';
    import type { LayoutProps } from './$types';

    let { children }: LayoutProps = $props();
</script>

<svelte:head>
    <link rel="icon" href={favicon} />
</svelte:head>

<main
    class="bg-gray-800 flex flex-col items-center justify-center w-full h-full"
>
    {@render children()}
</main>
