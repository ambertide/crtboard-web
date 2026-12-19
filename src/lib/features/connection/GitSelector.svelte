<script lang="ts">
    import IconGitFork from '#lib/assets/icons/IconGitFork.svelte';
    import IconGitForkWithSlash from '#lib/assets/icons/IconGitForkWithSlash.svelte';
    import { ServiceLocator } from '#lib/classes/ServiceLocator.svelte.ts';
    import Dropdown from '#lib/components/Dropdown.svelte';

  const locator = ServiceLocator.locator();
  const options = await locator.service('server').getAvailableGitRepos();

  interface Props {
    selected: string
  }

  let { selected = $bindable('') }: Props = $props();
</script>

<Dropdown
  emptyLabel="Select a Repository"
  bind:value={selected}
  options={options}
>
  {#snippet selectedIcon()}
    <IconGitFork />
  {/snippet}
  {#snippet emptyIcon()}
    <IconGitForkWithSlash />
  {/snippet}
</Dropdown>
