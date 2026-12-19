<script lang="ts">
  import IconPlugAndSocket from '#lib/assets/icons/IconPlugAndSocket.svelte';
  import { ServiceLocator } from '#lib/classes/ServiceLocator.svelte.ts';
  import Dropdown from '#lib/components/Dropdown.svelte';
  let locator = $derived(ServiceLocator.locator());
  const availableServers = $derived(await locator.service('server').getAvailable());
  const currentServer = $derived(locator.service('server').selectedServer);
</script>

<Dropdown
  bind:value={
    () => currentServer,
    v => locator.service('server').selectedServer = v
  }
  options={availableServers}
  emptyLabel="No Server Selected"
>
  {#snippet selectedIcon()}
    <IconPlugAndSocket></IconPlugAndSocket>
  {/snippet}
  {#snippet emptyIcon()}
    <IconPlugAndSocket></IconPlugAndSocket>
  {/snippet}
</Dropdown>
